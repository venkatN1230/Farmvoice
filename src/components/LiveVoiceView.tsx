import {
  AlertTriangle,
  ArrowLeft,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { LanguageCode } from '../types';
import { getLanguageOption } from '../utils/farmvoice';

interface LiveTurnItem {
  id: string;
  speaker: 'user' | 'assistant';
  text: string;
}

const LIVE_VOICES = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;

function pcmFloat32ToBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToFloat32Pcm(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(new ArrayBuffer(int16.length * 4));
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function LiveVoiceView({
  language,
  onBackHome,
}: {
  language: LanguageCode;
  onBackHome: () => void;
}) {
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [voiceName, setVoiceName] = useState<(typeof LIVE_VOICES)[number]>('Zephyr');
  const [micMuted, setMicMuted] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<LiveTurnItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const micMutedRef = useRef(false);
  micMutedRef.current = micMuted;

  const stopOutputPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped nodes
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const disconnectLive = useCallback(() => {
    stopOutputPlayback();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setStatus('disconnected');
  }, [stopOutputPlayback]);

  useEffect(() => {
    return () => {
      disconnectLive();
    };
  }, [disconnectLive]);

  const scheduleAudioChunk = useCallback((base64Pcm: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const samples = base64ToFloat32Pcm(base64Pcm);
    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.copyToChannel(samples, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime + 0.015, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;
    activeSourcesRef.current.add(source);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  }, []);

  const appendTranscript = useCallback((speaker: 'user' | 'assistant', chunk: string) => {
    const cleaned = chunk.trim();
    if (!cleaned) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        return [
          ...prev.slice(0, -1),
          { ...last, text: `${last.text} ${cleaned}`.trim() },
        ];
      }
      return [...prev.slice(-24), { id: `${speaker}_${Date.now()}`, speaker, text: cleaned }];
    });
  }, []);

  const connectLive = async () => {
    setErrorMsg(null);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${protocol}//${window.location.host}/live?lang=${encodeURIComponent(language)}&voice=${encodeURIComponent(voiceName)}`,
      );
      wsRef.current = ws;

      ws.onopen = () => {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (event) => {
          if (micMutedRef.current || ws.readyState !== WebSocket.OPEN) return;
          const pcm = event.inputBuffer.getChannelData(0);
          ws.send(JSON.stringify({ audio: pcmFloat32ToBase64(pcm) }));
        };
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.ready) {
            setStatus('connected');
          }
          if (msg.audio) {
            scheduleAudioChunk(msg.audio);
          }
          if (msg.interrupted) {
            stopOutputPlayback();
          }
          if (msg.inputTranscript) {
            appendTranscript('user', msg.inputTranscript);
          }
          if (msg.outputTranscript) {
            appendTranscript('assistant', msg.outputTranscript);
          }
          if (msg.error) {
            setErrorMsg(String(msg.error));
          }
          if (msg.closed) {
            disconnectLive();
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setErrorMsg('Live audio socket encountered an error.');
        disconnectLive();
      };

      ws.onclose = () => {
        disconnectLive();
      };
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Microphone access or Live Voice connection failed.',
      );
      disconnectLive();
    }
  };

  const handleSendTextTurn = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = textDraft.trim();
    if (!cleaned || status !== 'connected' || !wsRef.current) return;
    wsRef.current.send(JSON.stringify({ text: cleaned }));
    appendTranscript('user', cleaned);
    setTextDraft('');
  };

  const langOption = getLanguageOption(language);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              disconnectLive();
              onBackHome();
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#DCE4D8] hover:border-[#1B5E3A] text-sm font-medium text-[#1A261E] flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1A261E]">
              FarmVoice Live Conversation
            </h1>
            <p className="text-xs sm:text-sm text-[#526056]">
              Real-time bidirectional voice powered by gemini-3.8-live ({langOption.nativeName})
            </p>
          </div>
        </div>
      </div>

      <section className="bg-white rounded-3xl border border-[#DCE4D8] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6ECE4]">
          <div className="space-y-1">
            <p className="text-base font-semibold text-[#1A261E]">
              {status === 'connected'
                ? 'Live Voice Active — Speak anytime'
                : status === 'connecting'
                  ? 'Connecting to Live Voice...'
                  : 'Ready to start real-time voice conversation'}
            </p>
            <p className="text-sm text-[#526056]">
              Interrupt naturally mid-sentence; FarmVoice Live stops speaking and listens immediately.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="live-voice-select" className="text-xs font-medium text-[#526056]">
              Voice
            </label>
            <select
              id="live-voice-select"
              value={voiceName}
              disabled={status !== 'disconnected'}
              onChange={(e) => setVoiceName(e.target.value as (typeof LIVE_VOICES)[number])}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#F7F8F5] border border-[#D4DDD0] text-sm text-[#1A261E]"
            >
              {LIVE_VOICES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 py-4">
          {status === 'disconnected' ? (
            <button
              type="button"
              onClick={() => void connectLive()}
              className="min-h-[56px] px-7 py-3 rounded-full bg-[#1B5E3A] hover:bg-[#14482C] text-white font-semibold text-base flex items-center gap-2.5 shadow-sm transition-colors"
            >
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <span>Start Live Voice Call</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMicMuted((m) => !m)}
                className={`min-h-[52px] px-5 py-2.5 rounded-full font-medium text-sm flex items-center gap-2 border transition-colors ${
                  micMuted
                    ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                    : 'bg-[#EEF3EC] border-[#C6D5C0] text-[#14482C]'
                }`}
              >
                {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{micMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
              </button>

              <button
                type="button"
                onClick={disconnectLive}
                className="min-h-[52px] px-6 py-2.5 rounded-full bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold text-sm flex items-center gap-2 transition-colors"
              >
                <PhoneOff className="w-4 h-4" aria-hidden="true" />
                <span>End Call</span>
              </button>
            </>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5 text-sm text-[#78350F] flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Live Transcript Log */}
        <div className="space-y-3 bg-[#F7F8F5] rounded-2xl border border-[#E2E8DF] p-4 min-h-[220px] max-h-[340px] overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#526056]">
            <Volume2 className="w-3.5 h-3.5 text-[#1B5E3A]" />
            <span>Live Conversation Transcript</span>
          </div>
          {transcripts.length === 0 ? (
            <p className="text-sm text-[#6B7A6F] py-6 text-center">
              Start the Live Voice Call and ask about tractor hydraulics, pumps, or irrigation timing.
            </p>
          ) : (
            transcripts.map((item) => (
              <div
                key={item.id}
                className={`flex ${item.speaker === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    item.speaker === 'user'
                      ? 'bg-[#1B5E3A] text-white'
                      : 'bg-white border border-[#DCE4D8] text-[#1A261E]'
                  }`}
                >
                  {item.text}
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendTextTurn} className="flex items-center gap-2.5">
          <input
            type="text"
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            disabled={status !== 'connected'}
            placeholder={
              status === 'connected'
                ? 'Or send a quick text turn into the live session...'
                : 'Connect Live Voice first to send a live turn'
            }
            className="flex-1 min-w-0 min-h-[44px] px-4 py-2 rounded-xl bg-[#F7F8F5] border border-[#D4DDD0] text-sm text-[#1A261E] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={status !== 'connected' || !textDraft.trim()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B5E3A] text-white text-sm font-medium disabled:opacity-45 flex items-center gap-1.5"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </section>
    </main>
  );
}
