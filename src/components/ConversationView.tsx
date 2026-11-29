import {
  AlertTriangle,
  ArrowLeft,
  Mic,
  Plus,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ConversationSession, LanguageCode, VoiceStatus } from '../types';
import { TRANSLATIONS } from '../utils/farmvoice';
import { EquipmentCard } from './EquipmentCard';

interface ConversationViewProps {
  session: ConversationSession;
  language: LanguageCode;
  voiceStatus: VoiceStatus;
  liveCaption: string;
  voiceError: string | null;
  chatError: string | null;
  speakingMessageId: string | null;
  autoReadAloud: boolean;
  onToggleAutoRead: () => void;
  onBackHome: () => void;
  onNewConversation: () => void;
  onMicToggle: () => void;
  onSendText: (text: string) => void;
  onRetryLast?: () => void;
  onSpeakMessage: (text: string, messageId: string) => void;
  onStopSpeaking: () => void;
}

export function ConversationView({
  session,
  language,
  voiceStatus,
  liveCaption,
  voiceError,
  chatError,
  speakingMessageId,
  autoReadAloud,
  onToggleAutoRead,
  onBackHome,
  onNewConversation,
  onMicToggle,
  onSendText,
  onRetryLast,
  onSpeakMessage,
  onStopSpeaking,
}: ConversationViewProps) {
  const [inputText, setInputText] = useState('');
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const t = TRANSLATIONS[language];

  const isListening = voiceStatus === 'listening';
  const isBusy = voiceStatus === 'transcribing' || voiceStatus === 'thinking';
  const isSpeaking = voiceStatus === 'speaking';

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [session.messages.length, voiceStatus]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = inputText.trim();
    if (!cleaned || isBusy) return;
    setInputText('');
    onSendText(cleaned);
  };

  const latestAssistantIndex = [...session.messages]
    .reverse()
    .findIndex((m) => m.role === 'assistant');
  const lastAssistantId =
    latestAssistantIndex >= 0
      ? session.messages[session.messages.length - 1 - latestAssistantIndex].id
      : null;

  const statusText = isListening
    ? t.micListening
    : voiceStatus === 'transcribing'
      ? t.micTranscribing
      : voiceStatus === 'thinking'
        ? t.micThinking
        : isSpeaking
          ? t.micSpeaking
          : t.micTapToSpeak;

  return (
    <main className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col min-h-[calc(100dvh-4rem)]">
      {/* Workspace Action Bar */}
      <div className="bg-white rounded-2xl border border-[#DCE4D8] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-sm font-medium text-[#1A261E] hover:bg-[#EEF3EC] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.backToHome}</span>
          </button>
          <span className="text-[#D4DDD0]" aria-hidden="true">
            |
          </span>
          <span className="text-sm font-semibold text-[#1B5E3A] truncate">
            {t.modeLabels[session.mode]}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={autoReadAloud}
            onClick={onToggleAutoRead}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] ${
              autoReadAloud
                ? 'bg-[#E8F2EC] text-[#14482C]'
                : 'bg-[#F1F4EF] text-[#526056]'
            }`}
          >
            {autoReadAloud ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{t.autoReadLabel}</span>
          </button>

          <button
            type="button"
            onClick={onNewConversation}
            aria-label={t.newConversation}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F7F8F5] border border-[#DCE4D8] hover:border-[#1B5E3A] text-xs sm:text-sm font-medium text-[#1A261E] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.newConversation}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Conversation Thread */}
      <div
        className="flex-1 space-y-4 pb-6 overflow-y-auto"
        aria-live="polite"
        data-testid="conversation-thread"
      >
        {session.messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isThisSpeaking = speakingMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 space-y-3 ${
                  isUser
                    ? 'bg-[#1B5E3A] text-white'
                    : 'bg-white border border-[#DCE4D8] text-[#1A261E]'
                }`}
              >
                <p className="text-[15px] sm:text-base leading-relaxed whitespace-pre-line">
                  {msg.text}
                </p>

                {!isUser && msg.equipmentCards && msg.equipmentCards.length > 0 && (
                  <div className="space-y-3 pt-1">
                    {msg.equipmentCards.map((card, idx) => (
                      <EquipmentCard key={idx} card={card} language={language} />
                    ))}
                  </div>
                )}

                {!isUser && msg.safetyNote && (
                  <div className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5 flex items-start gap-2.5 text-sm text-[#78350F]">
                    <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-semibold block text-xs mb-0.5">
                        {t.safetyNoteLabel}
                      </span>
                      <span>{msg.safetyNote}</span>
                    </div>
                  </div>
                )}

                {!isUser && (
                  <div className="pt-1 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        isThisSpeaking
                          ? onStopSpeaking()
                          : onSpeakMessage(msg.speechText || msg.text, msg.id)
                      }
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] ${
                        isThisSpeaking
                          ? 'bg-[#FEF3C7] text-[#92400E]'
                          : 'bg-[#EEF3EC] text-[#14482C] hover:bg-[#DFEBDD]'
                      }`}
                    >
                      {isThisSpeaking ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>{t.stopAudioButton}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.listenButton}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Reply Options under latest assistant message */}
              {!isUser &&
                msg.id === lastAssistantId &&
                msg.quickReplies &&
                msg.quickReplies.length > 0 &&
                !isBusy && (
                  <div className="mt-2.5 flex flex-wrap gap-2 max-w-[92%] sm:max-w-[85%]">
                    {msg.quickReplies.map((replyText, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onSendText(replyText)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-[#C6D5C0] hover:border-[#1B5E3A] hover:bg-[#EEF3EC] text-sm font-medium text-[#14482C] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
                      >
                        {replyText}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          );
        })}

        {voiceStatus === 'thinking' && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#DCE4D8] rounded-2xl px-4 py-3 text-sm text-[#526056] flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1B5E3A] animate-pulse" aria-hidden="true" />
              <span>{t.micThinking}</span>
            </div>
          </div>
        )}

        {(voiceError || chatError) && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] px-4 py-3 text-sm text-[#78350F] flex items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{voiceError || chatError}</span>
            </div>
            {chatError && onRetryLast && (
              <button
                type="button"
                onClick={onRetryLast}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-[#92400E] text-white text-xs font-medium hover:bg-[#78350F] whitespace-nowrap shrink-0"
              >
                {t.sendButton}
              </button>
            )}
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Voice & Text Input Dock */}
      <div className="sticky bottom-0 z-20 pt-2 pb-3 bg-gradient-to-t from-[#F7F8F5] via-[#F7F8F5] to-transparent">
        <div className="bg-white rounded-2xl border border-[#DCE4D8] p-3 sm:p-4 shadow-sm space-y-2">
          {(isListening || voiceStatus === 'transcribing' || isSpeaking || liveCaption) && (
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#1B5E3A] px-1">
              <span>{liveCaption ? `“${liveCaption}”` : statusText}</span>
              {isSpeaking && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="text-[#92400E] hover:underline whitespace-nowrap"
                >
                  {t.micStopSpeaking}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onMicToggle}
              disabled={isBusy}
              aria-label={statusText}
              className={`min-w-[48px] min-h-[48px] w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] ${
                isListening
                  ? 'bg-[#B91C1C] text-white'
                  : isSpeaking
                    ? 'bg-[#A16207] text-white'
                    : isBusy
                      ? 'bg-[#526056] text-white cursor-wait'
                      : 'bg-[#1B5E3A] text-white hover:bg-[#14482C]'
              }`}
            >
              {isListening ? (
                <Square className="w-5 h-5 fill-current" aria-hidden="true" />
              ) : isSpeaking ? (
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <label htmlFor="chat-text-input" className="sr-only">
              {t.textInputPlaceholder}
            </label>
            <input
              id="chat-text-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.textInputPlaceholder}
              disabled={isBusy}
              className="flex-1 min-w-0 w-full min-h-[48px] px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D4DDD0] text-sm sm:text-base text-[#1A261E] placeholder:text-[#6B7A6F] focus:outline-none focus:border-[#1B5E3A] focus:ring-2 focus:ring-[#1B5E3A]/20"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isBusy}
              aria-label={t.sendButton}
              className="min-h-[48px] px-4 sm:px-5 rounded-xl bg-[#1B5E3A] text-white text-sm font-medium hover:bg-[#14482C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
            >
              <span className="hidden sm:inline">{t.sendButton}</span>
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
