import {
  ArrowRight,
  BookOpen,
  Bot,
  Box,
  Compass,
  Gamepad2,
  Image as ImageIcon,
  Mic,
  PhoneCall,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  Wrench,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  AssistantMode,
  ConversationSession,
  LanguageCode,
  VoiceStatus,
  WorkspaceView,
} from '../types';
import {
  LANGUAGES,
  TRANSLATIONS,
  formatConversationDate,
  getLanguageOption,
} from '../utils/farmvoice';

interface HomeViewProps {
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  voiceStatus: VoiceStatus;
  liveCaption: string;
  voiceError: string | null;
  onMicToggle: () => void;
  onSendText: (text: string, mode?: AssistantMode) => void;
  onStartMode: (mode: AssistantMode) => void;
  onNavigateView: (view: WorkspaceView) => void;
  recentConversations: ConversationSession[];
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
}

export function HomeView({
  language,
  onSelectLanguage,
  voiceStatus,
  liveCaption,
  voiceError,
  onMicToggle,
  onSendText,
  onStartMode,
  onNavigateView,
  recentConversations,
  onOpenConversation,
  onDeleteConversation,
}: HomeViewProps) {
  const [draftText, setDraftText] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [pumpImgFailed, setPumpImgFailed] = useState(false);
  const [tractorImgFailed, setTractorImgFailed] = useState(false);

  const t = TRANSLATIONS[language];
  const isListening = voiceStatus === 'listening';
  const isBusy = voiceStatus === 'transcribing' || voiceStatus === 'thinking';
  const isSpeaking = voiceStatus === 'speaking';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned || isBusy) return;
    setDraftText('');
    onSendText(cleaned, 'general');
  };

  const micLabel = isListening
    ? t.micListening
    : voiceStatus === 'transcribing'
      ? t.micTranscribing
      : voiceStatus === 'thinking'
        ? t.micThinking
        : isSpeaking
          ? t.micSpeaking
          : t.micTapToSpeak;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Main Stage: Voice Assistant Hero & Suggested Questions */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-[#DCE4D8] overflow-hidden shadow-xs">
            {/* Editorial Farmland Hero Header */}
            <div className="relative h-44 sm:h-52 bg-[#143D26] overflow-hidden">
              {!heroImgFailed && (
                <img
                  src="/src/assets/images/farmvoice_hero_field_1795929746969.jpg"
                  alt="Green irrigated farmland in India at morning light"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D2618]/90 via-[#0D2618]/55 to-[#0D2618]/25" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 text-white">
                <p className="text-xs sm:text-sm font-medium text-[#D6E8DC] mb-1">
                  {t.tagline}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                  {t.welcomeTitle}
                </h1>
              </div>
            </div>

            <div className="p-5 sm:p-7 space-y-6">
              <p className="text-base text-[#394A3E] leading-relaxed">
                {t.welcomeSubtitle}
              </p>

              {/* Prominent Native-Script Language Selector */}
              <div role="group" aria-label="Choose language" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {LANGUAGES.map((lang) => {
                  const selected = lang.code === language;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onSelectLanguage(lang.code)}
                      aria-pressed={selected}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] ${
                        selected
                          ? 'bg-[#1B5E3A] text-white'
                          : 'bg-[#EEF3EC] text-[#1A261E] hover:bg-[#E1EAE0]'
                      }`}
                    >
                      {lang.nativeName}
                    </button>
                  );
                })}
              </div>

              {/* Central Microphone Primary Focal Anchor */}
              <div className="py-4 flex flex-col items-center text-center space-y-4">
                <div className="relative flex items-center justify-center">
                  {(isListening || isSpeaking) && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 -m-3 rounded-full border-2 border-[#1B5E3A]/40 animate-ping"
                    />
                  )}
                  <button
                    type="button"
                    onClick={onMicToggle}
                    disabled={isBusy}
                    aria-label={micLabel}
                    className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1B5E3A]/35 shadow-md ${
                      isListening
                        ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                        : isSpeaking
                          ? 'bg-[#A16207] text-white hover:bg-[#854D0E]'
                          : isBusy
                            ? 'bg-[#526056] text-white cursor-wait'
                            : 'bg-[#1B5E3A] text-white hover:bg-[#14482C]'
                    }`}
                  >
                    {isListening ? (
                      <Square className="w-9 h-9 fill-current" aria-hidden="true" />
                    ) : isSpeaking ? (
                      <Volume2 className="w-10 h-10" aria-hidden="true" />
                    ) : (
                      <Mic className="w-10 h-10" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="space-y-1 max-w-md">
                  <p className="text-base sm:text-lg font-semibold text-[#1A261E]" aria-live="polite">
                    {micLabel}
                  </p>
                  {liveCaption && (
                    <p className="text-sm text-[#1B5E3A] bg-[#EEF3EC] rounded-xl px-3.5 py-2">
                      “{liveCaption}”
                    </p>
                  )}
                  {voiceError && (
                    <p
                      role="alert"
                      className="text-sm text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] rounded-xl px-3.5 py-2.5"
                    >
                      {voiceError}
                    </p>
                  )}
                </div>
              </div>

              {/* Text Input Fallback */}
              <form onSubmit={handleSubmit} className="pt-2 border-t border-[#E6ECE4]">
                <label htmlFor="home-question-input" className="block text-xs font-medium text-[#526056] mb-2">
                  {t.orTypeBelow}
                </label>
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    id="home-question-input"
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={t.textInputPlaceholder}
                    disabled={isBusy}
                    className="flex-1 min-w-0 w-full min-h-[46px] px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D4DDD0] text-sm sm:text-base text-[#1A261E] placeholder:text-[#6B7A6F] focus:outline-none focus:border-[#1B5E3A] focus:ring-2 focus:ring-[#1B5E3A]/20"
                  />
                  <button
                    type="submit"
                    disabled={!draftText.trim() || isBusy}
                    className="min-h-[46px] px-4 sm:px-5 py-2.5 rounded-xl bg-[#1B5E3A] text-white text-sm font-medium hover:bg-[#14482C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
                  >
                    <span>{t.sendButton}</span>
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Suggested Voice Questions */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[#1A261E] px-1">
              {t.suggestedQuestionsTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {t.suggestedQuestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSendText(item.text, item.mode)}
                  className="text-left p-4 rounded-2xl bg-white border border-[#DCE4D8] hover:border-[#1B5E3A] hover:bg-[#F3F7F2] transition-colors flex items-start justify-between gap-3 min-h-[64px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
                >
                  <span className="text-sm font-medium text-[#1A261E] leading-snug">
                    {item.text}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#1B5E3A] shrink-0 mt-0.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          {/* Static Offline Quick Tips Section */}
          <section
            aria-labelledby="quick-tips-heading"
            className="bg-white rounded-2xl border border-[#DCE4D8] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start gap-2.5 border-b border-[#E6ECE4] pb-3">
              <ShieldCheck className="w-5 h-5 text-[#1B5E3A] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 id="quick-tips-heading" className="text-base font-semibold text-[#1A261E]">
                  {t.quickTipsTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[#526056] mt-0.5">
                  {t.quickTipsSubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 pt-1">
              {t.quickTips.map((item, idx) => (
                <article
                  key={idx}
                  className="space-y-1.5"
                >
                  <p className="text-xs font-medium text-[#1B5E3A]">{item.category}</p>
                  <h3 className="text-sm font-semibold text-[#1A261E] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#394A3E] leading-relaxed">{item.tip}</p>
                </article>
              ))}
            </div>
          </section>
        </section>

        {/* Right Column: Module Shortcuts & Recent Conversations */}
        <aside className="lg:col-span-5 space-y-6">
          {/* 3 Core Module Shortcuts */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#1A261E] px-1">{t.modulesTitle}</h2>

            {/* Shortcut 1: Equipment Advisor */}
            <button
              type="button"
              onClick={() => onStartMode('advisor')}
              className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] transition-colors overflow-hidden flex items-stretch min-h-[108px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
            >
              <div className="w-24 sm:w-28 shrink-0 bg-[#E6EEE4] relative overflow-hidden">
                {!pumpImgFailed ? (
                  <img
                    src="/src/assets/images/farm_water_pump_1795929746530.jpg"
                    alt="Agricultural water pump irrigating a green farm"
                    referrerPolicy="no-referrer"
                    onError={() => setPumpImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#1B5E3A]">
                    <Compass className="w-7 h-7" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1A261E]">{t.moduleAdvisorTitle}</h3>
                  <ArrowRight className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm text-[#526056] mt-1 leading-snug">{t.moduleAdvisorDesc}</p>
              </div>
            </button>

            {/* Shortcut 2: Understand My Machine */}
            <button
              type="button"
              onClick={() => onStartMode('understand')}
              className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] transition-colors overflow-hidden flex items-stretch min-h-[108px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
            >
              <div className="w-24 sm:w-28 shrink-0 bg-[#EEF3EC] flex items-center justify-center p-3">
                <svg
                  viewBox="0 0 64 64"
                  className="w-12 h-12 text-[#1B5E3A]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <circle cx="32" cy="32" r="14" />
                  <circle cx="32" cy="32" r="5" />
                  <path d="M32 10v6M32 48v6M10 32h6M48 32h6M16.5 16.5l4.2 4.2M43.3 43.3l4.2 4.2M47.5 16.5l-4.2 4.2M20.7 43.3l-4.2 4.2" />
                </svg>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1A261E]">{t.moduleUnderstandTitle}</h3>
                  <BookOpen className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm text-[#526056] mt-1 leading-snug">{t.moduleUnderstandDesc}</p>
              </div>
            </button>

            {/* Shortcut 3: Operation & Maintenance */}
            <button
              type="button"
              onClick={() => onStartMode('maintenance')}
              className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] transition-colors overflow-hidden flex items-stretch min-h-[108px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
            >
              <div className="w-24 sm:w-28 shrink-0 bg-[#E6EEE4] relative overflow-hidden">
                {!tractorImgFailed ? (
                  <img
                    src="/src/assets/images/farm_tractor_care_1795929746777.jpg"
                    alt="Compact farm tractor with maintenance tools neatly arranged"
                    referrerPolicy="no-referrer"
                    onError={() => setTractorImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#1B5E3A]">
                    <Wrench className="w-7 h-7" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1A261E]">{t.moduleMaintenanceTitle}</h3>
                  <Wrench className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm text-[#526056] mt-1 leading-snug">{t.moduleMaintenanceDesc}</p>
              </div>
            </button>
          </section>

          {/* AI Studios & 3D Field Lab */}
          <section aria-labelledby="studios-lab-heading" className="space-y-3">
            <h2 id="studios-lab-heading" className="text-base font-semibold text-[#1A261E] px-1">
              AI Studios &amp; 3D Field Lab
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateView('chatbot')}
                className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] p-3.5 transition-colors flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EEF3EC] text-[#1B5E3A] flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1A261E]">Specialist Gemini Chatbot</p>
                  <p className="text-xs text-[#526056] line-clamp-1">Multi-role expert with model selector</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('live')}
                className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] p-3.5 transition-colors flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EEF3EC] text-[#1B5E3A] flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1A261E]">Live Voice Stream</p>
                  <p className="text-xs text-[#526056] line-clamp-1">Real-time bidirectional voice with Gemini</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('studio')}
                className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] p-3.5 transition-colors flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EEF3EC] text-[#1B5E3A] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1A261E]">Image &amp; Video Studio</p>
                  <p className="text-xs text-[#526056] line-clamp-1">Create, edit photos, and animate clips</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('scene3d')}
                className="w-full text-left bg-white rounded-2xl border border-[#DCE4D8] hover:border-[#1B5E3A] p-3.5 transition-colors flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EEF3EC] text-[#1B5E3A] flex items-center justify-center shrink-0">
                  <Box className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1A261E]">3D Machine Inspector</p>
                  <p className="text-xs text-[#526056] line-clamp-1">Orbit tractor, pump &amp; borewell in 3D</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('game3d')}
                className="w-full text-left bg-[#143D26] text-white rounded-2xl border border-[#1B5E3A] hover:bg-[#1B5E3A] p-3.5 transition-colors flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B84C] sm:col-span-2 lg:col-span-1"
              >
                <span className="w-10 h-10 rounded-xl bg-[#E6B84C] text-[#143D26] flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Harvest Run 3D Game</p>
                  <p className="text-xs text-[#D6E8DC] line-clamp-1">Drive tractor, irrigate plots &amp; dodge hazards</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#E6B84C] shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Recent Conversations */}
          <section className="bg-white rounded-2xl border border-[#DCE4D8] p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#1A261E]">{t.recentConversationsTitle}</h2>

            {recentConversations.length === 0 ? (
              <p className="text-sm text-[#526056] py-3 leading-relaxed">
                {t.noRecentConversations}
              </p>
            ) : (
              <ul className="divide-y divide-[#E6ECE4]">
                {recentConversations.slice(0, 6).map((conv) => {
                  const convLang = getLanguageOption(conv.language);
                  const dateLabel = formatConversationDate(conv.updatedAt, language);
                  return (
                    <li key={conv.id} className="py-2.5 first:pt-1 last:pb-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.id)}
                        className="flex-1 text-left min-h-[44px] py-1 px-1.5 rounded-lg hover:bg-[#F4F7F2] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
                      >
                        <p className="text-sm font-medium text-[#1A261E] line-clamp-1">
                          {conv.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-[#526056] mt-0.5">
                          <span>{convLang.nativeName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{t.modeLabels[conv.mode]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{dateLabel}</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(conv.id)}
                        aria-label={`${t.deleteConversationLabel}: ${conv.title}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#6B7A6F] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
