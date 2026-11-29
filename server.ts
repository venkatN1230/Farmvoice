import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type LiveServerMessage,
} from '@google/genai';
import {
  buildSystemInstruction,
  getLanguageOption,
  stripMarkdownForSpeech,
} from './src/utils/farmvoice.ts';
import {
  buildSpecialistSystemInstruction,
  isValidChatbotRole,
  isValidGeminiChatModel,
} from './src/utils/chatbotModels.ts';
import type { AssistantMode, ChatbotRoleId, GeminiChatModelId, LanguageCode } from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);

class MissingApiKeyError extends Error {
  constructor() {
    super(
      'GEMINI_API_KEY is not set on the server. Configure GEMINI_API_KEY to enable Gemini AI features.',
    );
    this.name = 'MissingApiKeyError';
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_GEMINI_API_KEY') {
    throw new MissingApiKeyError();
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isMissingApiKeyError(err: unknown): boolean {
  return err instanceof MissingApiKeyError;
}

function isValidLanguage(lang: unknown): lang is LanguageCode {
  return typeof lang === 'string' && ['ml', 'ta', 'te', 'kn', 'hi', 'en'].includes(lang);
}

function isValidMode(mode: unknown): mode is AssistantMode {
  return typeof mode === 'string' && ['general', 'advisor', 'understand', 'maintenance'].includes(mode);
}

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return String(parsed.error.message);
  } catch {
    // Not raw JSON
  }
  return raw;
}

function isPaidTierOrQuotaError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('billing') ||
    lower.includes('paid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  );
}

function formatApiFailure(err: unknown, modelName: string): { status: number; message: string; requiresBillingKey: boolean; missingApiKey: boolean } {
  const raw = extractReadableError(err);
  if (isMissingApiKeyError(err)) {
    return {
      status: 503,
      requiresBillingKey: false,
      missingApiKey: true,
      message: raw,
    };
  }
  if (isPaidTierOrQuotaError(raw)) {
    return {
      status: 402,
      requiresBillingKey: true,
      missingApiKey: false,
      message: `${modelName} requires a billing-enabled Gemini API key or higher quota. Please select a billing-enabled API key in Settings > Secrets, or switch to Gemini 4 Hydrogen for standard chat.`,
    };
  }
  if (isTransientError(err)) {
    return { status: 503, requiresBillingKey: false, missingApiKey: false, message: raw };
  }
  return { status: 500, requiresBillingKey: false, missingApiKey: false, message: raw };
}

function isTransientError(err: unknown): boolean {
  const msg = extractReadableError(err).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('timeout') ||
    msg.includes('econnreset')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err) || attempt === maxAttempts - 1) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    const hasApiKey = Boolean(key && key !== 'MY_GEMINI_API_KEY' && key !== 'YOUR_GEMINI_API_KEY');
    res.json({ ok: true, hasApiKey });
  });

  // 1. Existing FarmVoice Voice-First Assistant Route
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, language, mode } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Conversation messages are required.' });
      }

      const safeLang: LanguageCode = isValidLanguage(language) ? language : 'en';
      const safeMode: AssistantMode = isValidMode(mode) ? mode : 'general';

      const contents = messages
        .filter(
          (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
            typeof m === 'object' &&
            m !== null &&
            'role' in m &&
            'text' in m &&
            typeof (m as { text: unknown }).text === 'string' &&
            (m as { text: string }).text.trim().length > 0,
        )
        .map((m) => ({
          role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
          parts: [{ text: m.text }],
        }));

      if (contents.length === 0) {
        return res.status(400).json({ error: 'At least one non-empty message is required.' });
      }

      const ai = getAiClient();
      const requestConfig = {
        systemInstruction: buildSystemInstruction(safeLang, safeMode),
        responseMimeType: 'application/json' as const,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Warm, clear, patient response in the farmer selected language.',
            },
            speechText: {
              type: Type.STRING,
              description: 'Natural spoken version of the reply with no markdown symbols, easy to listen to.',
            },
            quickReplies: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Optional 2 to 4 short tappable choices or follow-up questions in the selected language.',
            },
            safetyNote: {
              type: Type.STRING,
              description: 'Optional clear safety warning if discussing operation, electricity, fuel, or repair.',
            },
            titleSuggestion: {
              type: Type.STRING,
              description: 'Short 3 to 6 word title summarizing the topic in the selected language.',
            },
            equipmentCards: {
              type: Type.ARRAY,
              description: 'Populate only when ready to recommend suitable machinery categories.',
              items: {
                type: Type.OBJECT,
                properties: {
                  categoryName: { type: Type.STRING },
                  simpleExplanation: { type: Type.STRING },
                  keySpecs: { type: Type.ARRAY, items: { type: Type.STRING } },
                  advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                  limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
                  estimatedPriceRange: { type: Type.STRING },
                  priceNote: { type: Type.STRING },
                },
                required: [
                  'categoryName',
                  'simpleExplanation',
                  'keySpecs',
                  'advantages',
                  'limitations',
                  'estimatedPriceRange',
                  'priceNote',
                ],
              },
            },
          },
          required: ['reply', 'speechText'],
        },
      };

      let response;
      try {
        response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents,
            config: {
              ...requestConfig,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        );
      } catch (primaryErr) {
        if (!isTransientError(primaryErr)) throw primaryErr;
        response = await withRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.1-flash-lite',
              contents,
              config: requestConfig,
            }),
          2,
        );
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Empty response from assistant model.' });
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          reply: rawText,
          speechText: stripMarkdownForSpeech(rawText),
        };
      }

      return res.json({
        reply: typeof parsed.reply === 'string' ? parsed.reply : rawText,
        speechText:
          typeof parsed.speechText === 'string' && parsed.speechText.trim().length > 0
            ? parsed.speechText
            : stripMarkdownForSpeech(typeof parsed.reply === 'string' ? parsed.reply : rawText),
        quickReplies: Array.isArray(parsed.quickReplies)
          ? parsed.quickReplies.filter((item): item is string => typeof item === 'string').slice(0, 4)
          : [],
        safetyNote: typeof parsed.safetyNote === 'string' ? parsed.safetyNote : undefined,
        titleSuggestion: typeof parsed.titleSuggestion === 'string' ? parsed.titleSuggestion : undefined,
        equipmentCards: Array.isArray(parsed.equipmentCards) ? parsed.equipmentCards : [],
      });
    } catch (err: unknown) {
      const message = extractReadableError(err);
      const missingApiKey = isMissingApiKeyError(err);
      console.error('/api/chat error:', message);
      return res
        .status(missingApiKey || isTransientError(err) ? 503 : 500)
        .json({ error: message, missingApiKey });
    }
  });

  // 2. Multi-Role Specialist Gemini Chatbot Route (Hydrogen / Flash-Lite / Neon / Carbon)
  app.post('/api/specialist-chat', async (req, res) => {
    const { messages, roleId, modelId, language } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Conversation messages are required.' });
    }

    const safeRole: ChatbotRoleId = isValidChatbotRole(roleId) ? roleId : 'agronomist';
    const safeModel: GeminiChatModelId = isValidGeminiChatModel(modelId)
      ? modelId
      : 'gemini-4-hydrogen';
    const safeLang: LanguageCode = isValidLanguage(language) ? language : 'en';

    const contents = messages
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          'role' in m &&
          'text' in m &&
          typeof (m as { text: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0,
      )
      .map((m) => ({
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: m.text }],
      }));

    if (contents.length === 0) {
      return res.status(400).json({ error: 'At least one non-empty message is required.' });
    }

    try {
      const ai = getAiClient();
      const systemInstruction = buildSpecialistSystemInstruction(safeRole, safeLang);
      const thinkingConfig =
        safeModel === 'gemini-4-carbon' || safeModel === 'gemini-4-neon'
          ? { thinkingLevel: ThinkingLevel.HIGH }
          : safeModel === 'gemini-4-hydrogen'
            ? { thinkingLevel: ThinkingLevel.LOW }
            : undefined;

      let actualModel: GeminiChatModelId = safeModel;
      let response;
      try {
        response = await withRetry(() =>
          ai.models.generateContent({
            model: safeModel,
            contents,
            config: {
              systemInstruction,
              ...(thinkingConfig ? { thinkingConfig } : {}),
            },
          }),
        );
      } catch (primaryErr) {
        if (safeModel === 'gemini-4-hydrogen' && isTransientError(primaryErr)) {
          actualModel = 'gemini-3.1-flash-lite';
          response = await withRetry(
            () =>
              ai.models.generateContent({
                model: 'gemini-3.1-flash-lite',
                contents,
                config: { systemInstruction },
              }),
            2,
          );
        } else {
          throw primaryErr;
        }
      }

      const reply = (response.text ?? '').trim();
      if (!reply) {
        return res.status(502).json({ error: 'Empty response from specialist model.' });
      }
      return res.json({ reply, modelUsed: actualModel });
    } catch (err: unknown) {
      const failure = formatApiFailure(err, safeModel);
      console.error('/api/specialist-chat error:', failure.message);
      return res
        .status(failure.status)
        .json({
          error: failure.message,
          requiresBillingKey: failure.requiresBillingKey,
          missingApiKey: failure.missingApiKey,
        });
    }
  });

  // 3. Image Creation & Editing Route (gemini-nano-banana-2.1 via Interactions API)
  app.post('/api/images', async (req, res) => {
    const { prompt, sourceImageBase64, sourceMimeType, aspectRatio, imageSize } = req.body ?? {};
    if (typeof prompt !== 'string' || prompt.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide an image prompt.' });
    }

    const safeRatio =
      typeof aspectRatio === 'string' && ['1:1', '16:9', '9:16', '4:3'].includes(aspectRatio)
        ? aspectRatio
        : '1:1';
    const safeSize =
      typeof imageSize === 'string' && ['1K', '2K'].includes(imageSize) ? imageSize : '1K';
    const cleanPrompt = prompt.trim().slice(0, 1200);

    try {
      const ai = getAiClient();
      const hasSource =
        typeof sourceImageBase64 === 'string' && sourceImageBase64.trim().length > 20;
      const safeMime =
        typeof sourceMimeType === 'string' && sourceMimeType.startsWith('image/')
          ? sourceMimeType
          : 'image/png';

      const input = hasSource
        ? [
            {
              type: 'image' as const,
              data: sourceImageBase64.trim(),
              mime_type: safeMime,
            },
            {
              type: 'text' as const,
              text: cleanPrompt,
            },
          ]
        : cleanPrompt;

      const interaction = await ai.interactions.create({
        model: 'gemini-nano-banana-2.1',
        input,
        response_modalities: ['image', 'text'],
        generation_config: {
          image_config: {
            aspect_ratio: safeRatio,
            image_size: safeSize,
          },
        },
      });

      let outBase64: string | undefined;
      let outMime = 'image/png';
      let caption = '';

      if (interaction.output_image?.data) {
        outBase64 = interaction.output_image.data;
        outMime = interaction.output_image.mime_type || 'image/png';
      }

      if (Array.isArray(interaction.steps)) {
        for (const step of interaction.steps) {
          if (step.type === 'model_output' && Array.isArray(step.content)) {
            for (const part of step.content) {
              if (part.type === 'image' && part.data && !outBase64) {
                outBase64 = part.data;
                outMime = part.mime_type || 'image/png';
              } else if (part.type === 'text' && part.text) {
                caption += part.text;
              }
            }
          }
        }
      }

      if (!outBase64) {
        return res.status(502).json({ error: 'No image output returned by gemini-nano-banana-2.1.' });
      }

      return res.json({
        imageBase64: outBase64,
        mimeType: outMime,
        caption: caption.trim() || undefined,
        model: 'gemini-nano-banana-2.1',
      });
    } catch (err: unknown) {
      const failure = formatApiFailure(err, 'gemini-nano-banana-2.1');
      console.error('/api/images error:', failure.message);
      return res
        .status(failure.status)
        .json({
          error: failure.message,
          requiresBillingKey: failure.requiresBillingKey,
          missingApiKey: failure.missingApiKey,
        });
    }
  });

  // 4. Animate Image into Video Route (gemini-omni-1.2-flash via Interactions API)
  app.post('/api/videos', async (req, res) => {
    const { imageBase64, mimeType, prompt, aspectRatio, duration } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 20) {
      return res.status(400).json({ error: 'Please upload a starting image to animate.' });
    }
    if (typeof prompt !== 'string' || prompt.trim().length < 2) {
      return res.status(400).json({ error: 'Please describe the motion to animate.' });
    }

    const safeMime =
      typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/png';
    const safeRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
    const safeDuration = duration === '5s' || duration === '10s' ? duration : '5s';

    try {
      const ai = getAiClient();
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            {
              type: 'image',
              mime_type: safeMime,
              data: imageBase64.trim(),
            },
            {
              type: 'text',
              text: prompt.trim().slice(0, 1000),
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeRatio,
            duration: safeDuration,
          },
        },
        { timeout: 300000 },
      );

      const videoPart = interaction.output_video;
      if (!videoPart?.data) {
        return res.status(502).json({ error: 'No video data returned from gemini-omni-1.2-flash.' });
      }

      return res.json({
        videoBase64: videoPart.data,
        mimeType: videoPart.mime_type || 'video/mp4',
        model: 'gemini-omni-1.2-flash',
      });
    } catch (err: unknown) {
      const failure = formatApiFailure(err, 'gemini-omni-1.2-flash');
      console.error('/api/videos error:', failure.message);
      return res
        .status(failure.status)
        .json({
          error: failure.message,
          requiresBillingKey: failure.requiresBillingKey,
          missingApiKey: failure.missingApiKey,
        });
    }
  });

  // 5. Existing Transcription & TTS Endpoints
  app.post('/api/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, language } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || audioBase64.length < 16) {
        return res.status(400).json({ error: 'Valid audio data is required.' });
      }

      const safeLang: LanguageCode = isValidLanguage(language) ? language : 'en';
      const langOption = getLanguageOption(safeLang);
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/') ? mimeType : 'audio/webm';

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: safeMime,
                  data: audioBase64,
                },
              },
              {
                text: `Transcribe the spoken audio accurately. The speaker is an Indian farmer whose selected language is ${langOption.englishName} (${langOption.nativeName}), though they may speak in ${langOption.englishName} or Indian English. Return only the transcribed speech text without extra commentary.`,
              },
            ],
          },
        }),
      );

      const transcript = (response.text ?? '').trim();
      return res.json({ text: transcript });
    } catch (err: unknown) {
      const message = extractReadableError(err);
      const missingApiKey = isMissingApiKeyError(err);
      console.error('/api/transcribe error:', message);
      return res
        .status(missingApiKey || isTransientError(err) ? 503 : 500)
        .json({ error: message, missingApiKey });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, language } = req.body ?? {};
      if (typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }

      const safeLang: LanguageCode = isValidLanguage(language) ? language : 'en';
      const langOption = getLanguageOption(safeLang);
      const cleanText = stripMarkdownForSpeech(text).slice(0, 2000);

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: `Warm, calm, patient agricultural advisor speaking clearly in ${langOption.englishName}`,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        }),
      );

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const audioBase64 = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType || 'audio/wav';

      if (!audioBase64) {
        return res.status(502).json({ error: 'No audio returned from speech model.' });
      }

      return res.json({ audioBase64, mimeType });
    } catch (err: unknown) {
      const message = extractReadableError(err);
      const missingApiKey = isMissingApiKeyError(err);
      console.error('/api/tts error:', message);
      return res
        .status(missingApiKey || isTransientError(err) ? 503 : 500)
        .json({ error: message, missingApiKey });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);

  // 6. Real-Time Live Voice Conversations WebSocket Bridge (gemini-3.8-live)
  const wss = new WebSocketServer({ server: httpServer, path: '/live' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    const url = new URL(req.url || '/live', 'http://localhost');
    const langParam = url.searchParams.get('lang');
    const voiceParam = url.searchParams.get('voice');
    const safeLang: LanguageCode = isValidLanguage(langParam) ? langParam : 'en';
    const langOption = getLanguageOption(safeLang);
    const validVoices = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'];
    const voiceName = voiceParam && validVoices.includes(voiceParam) ? voiceParam : 'Zephyr';

    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    try {
      const ai = getAiClient();
      session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          systemInstruction: `You are FarmVoice Live, a warm, patient agricultural machinery specialist conversing in real time. Speak clearly and concisely in ${langOption.englishName} (${langOption.nativeName}) with practical, safe farming guidance. Avoid heavy jargon.`,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ready: true }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text }),
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text }),
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ error: extractReadableError(err) }));
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ closed: true }));
            }
          },
        },
      });
    } catch (err) {
      const message = extractReadableError(err);
      console.error('/live connection error:', message);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const payload = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (typeof payload.audio === 'string' && payload.audio.length > 0) {
          session.sendRealtimeInput({
            audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (typeof payload.text === 'string' && payload.text.trim().length > 0) {
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: payload.text.trim() }] }],
            turnComplete: true,
          });
        }
      } catch (err) {
        console.error('/live message error:', extractReadableError(err));
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FarmVoice server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FarmVoice server:', err);
  process.exit(1);
});
