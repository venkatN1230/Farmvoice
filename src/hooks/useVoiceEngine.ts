import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode, VoiceStatus } from '../types';
import { TRANSLATIONS, getLanguageOption } from '../utils/farmvoice';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function useVoiceEngine(language: LanguageCode, onTranscriptReady: (text: string) => void) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [liveCaption, setLiveCaption] = useState<string>('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<SpeechRecognitionInstance | null>(null);
  const liveCaptionRef = useRef<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const onTranscriptRef = useRef(onTranscriptReady);
  onTranscriptRef.current = onTranscriptReady;

  const stopAudioPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setVoiceStatus((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const cleanupRecordingTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      speechRecRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupRecordingTracks();
      stopAudioPlayback();
    };
  }, [cleanupRecordingTracks, stopAudioPlayback]);

  const stopListening = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore
      }
    }
  }, []);

  const startListening = useCallback(async () => {
    const t = TRANSLATIONS[language];
    setVoiceError(null);
    stopAudioPlayback();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError(t.micUnavailable);
      setVoiceStatus('error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];
      liveCaptionRef.current = '';
      setLiveCaption('');

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
      const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      // Optional live caption preview using browser Web Speech API when supported
      const SpeechRec = getSpeechRecognitionCtor();
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = getLanguageOption(language).bcp47;
          rec.interimResults = true;
          rec.continuous = true;
          rec.onresult = (event) => {
            let combined = '';
            for (let i = 0; i < event.results.length; i += 1) {
              combined += event.results[i][0]?.transcript ?? '';
            }
            const trimmed = combined.trim();
            liveCaptionRef.current = trimmed;
            setLiveCaption(trimmed);
          };
          rec.onerror = () => {
            // Silently ignore browser speech fallback error; Gemini transcribe handles the audio
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Ignore SpeechRecognition start errors
        }
      }

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        cleanupRecordingTracks();
        const mimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];

        if (audioBlob.size < 256) {
          const fallbackText = liveCaptionRef.current.trim();
          if (fallbackText) {
            setVoiceStatus('idle');
            setLiveCaption('');
            onTranscriptRef.current(fallbackText);
          } else {
            setVoiceStatus('idle');
          }
          return;
        }

        setVoiceStatus('transcribing');
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const cleanMime = mimeType.split(';')[0] || 'audio/webm';
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: cleanMime,
              language,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data?.error || 'Transcription error');
          }

          const transcript = typeof data.text === 'string' && data.text.trim().length > 0
            ? data.text.trim()
            : liveCaptionRef.current.trim();

          setLiveCaption('');
          setVoiceStatus('idle');

          if (transcript) {
            onTranscriptRef.current(transcript);
          } else {
            setVoiceError(t.micUnavailable);
          }
        } catch {
          const fallbackText = liveCaptionRef.current.trim();
          setLiveCaption('');
          if (fallbackText) {
            setVoiceStatus('idle');
            onTranscriptRef.current(fallbackText);
          } else {
            setVoiceStatus('error');
            setVoiceError(t.apiErrorFallback);
          }
        }
      };

      recorder.start(250);
      setVoiceStatus('listening');
    } catch (err: unknown) {
      cleanupRecordingTracks();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceError(t.micPermissionDenied);
      } else {
        setVoiceError(t.micUnavailable);
      }
      setVoiceStatus('error');
    }
  }, [cleanupRecordingTracks, language, stopAudioPlayback]);

  const speakText = useCallback(
    async (text: string, lang: LanguageCode, messageId: string) => {
      if (!text.trim()) return;
      stopAudioPlayback();
      setSpeakingMessageId(messageId);
      setVoiceStatus('speaking');

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: lang }),
        });

        if (!res.ok) {
          throw new Error('TTS API failed');
        }

        const data = await res.json();
        if (!data?.audioBase64) {
          throw new Error('Empty audio payload');
        }

        const byteChars = atob(data.audioBase64);
        const byteNums = new Uint8Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i += 1) {
          byteNums[i] = byteChars.charCodeAt(i);
        }
        const wavBlob = new Blob([byteNums], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(wavBlob);
        audioUrlRef.current = url;

        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          stopAudioPlayback();
        };
        audio.onerror = () => {
          stopAudioPlayback();
        };

        await audio.play();
      } catch {
        // Graceful browser SpeechSynthesis fallback if Gemini TTS is unavailable or autoplay blocked
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = getLanguageOption(lang).bcp47;
            utterance.rate = 0.94;
            utterance.onend = () => {
              setSpeakingMessageId(null);
              setVoiceStatus((prev) => (prev === 'speaking' ? 'idle' : prev));
            };
            utterance.onerror = () => {
              setSpeakingMessageId(null);
              setVoiceStatus((prev) => (prev === 'speaking' ? 'idle' : prev));
            };
            window.speechSynthesis.speak(utterance);
            return;
          } catch {
            // Fall through
          }
        }
        setSpeakingMessageId(null);
        setVoiceStatus('idle');
      }
    },
    [stopAudioPlayback],
  );

  return {
    voiceStatus,
    setVoiceStatus,
    liveCaption,
    voiceError,
    setVoiceError,
    speakingMessageId,
    startListening,
    stopListening,
    speakText,
    stopAudioPlayback,
  };
}
