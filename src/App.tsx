import { useCallback, useEffect, useRef, useState } from 'react';
import { ConversationView } from './components/ConversationView';
import { HarvestGameView } from './components/HarvestGameView';
import { HomeView } from './components/HomeView';
import { LiveVoiceView } from './components/LiveVoiceView';
import { MediaStudioView } from './components/MediaStudioView';
import { Scene3DView } from './components/Scene3DView';
import { SpecialistChatbotView } from './components/SpecialistChatbotView';
import { TopBar } from './components/TopBar';
import { FirebaseProvider, useFirebase } from './contexts/FirebaseContext';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import { syncConversationMessageToFirestore } from './lib/firebase';
import type {
  AssistantMode,
  ChatMessage,
  ConversationSession,
  LanguageCode,
  WorkspaceView,
} from './types';
import {
  LANG_STORAGE_KEY,
  TRANSLATIONS,
  createConversation,
  deriveConversationTitle,
  loadStoredConversations,
  removeConversation,
  saveStoredConversations,
  stripMarkdownForSpeech,
  upsertConversation,
} from './utils/farmvoice';

function getInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && ['ml', 'ta', 'te', 'kn', 'hi', 'en'].includes(saved)) {
      return saved as LanguageCode;
    }
  } catch {
    // Ignore storage read error
  }
  return 'en';
}

function getInitialWorkspaceView(): { view: WorkspaceView; autostartGame: boolean } {
  if (typeof window === 'undefined') return { view: 'home', autostartGame: false };
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const autostart = params.get('autostart') === '1';
  if (
    rawView === 'chatbot' ||
    rawView === 'live' ||
    rawView === 'studio' ||
    rawView === 'scene3d' ||
    rawView === 'game3d'
  ) {
    return { view: rawView, autostartGame: autostart };
  }
  if (autostart) {
    return { view: 'game3d', autostartGame: true };
  }
  return { view: 'home', autostartGame: false };
}

function FarmVoiceWorkspace({
  language,
  onChangeLanguage,
}: {
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
}) {
  const { user, syncLanguagePreference } = useFirebase();
  const initialRoute = getInitialWorkspaceView();

  const [conversations, setConversations] = useState<ConversationSession[]>(() =>
    loadStoredConversations(typeof window !== 'undefined' ? window.localStorage : null),
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<WorkspaceView>(initialRoute.view);
  const [activeMode, setActiveMode] = useState<AssistantMode>('general');
  const [autoReadAloud, setAutoReadAloud] = useState<boolean>(true);
  const [chatError, setChatError] = useState<string | null>(null);

  const activeSession =
    conversations.find((c) => c.id === activeSessionId) ?? null;

  const stateRef = useRef({
    language,
    conversations,
    activeSession,
    activeMode,
    autoReadAloud,
    user,
  });
  stateRef.current = {
    language,
    conversations,
    activeSession,
    activeMode,
    autoReadAloud,
    user,
  };

  useEffect(() => {
    saveStoredConversations(
      typeof window !== 'undefined' ? window.localStorage : null,
      conversations,
    );
  }, [conversations]);

  const handleSelectLanguage = useCallback(
    (lang: LanguageCode) => {
      onChangeLanguage(lang);
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, lang);
      } catch {
        // Ignore storage write error
      }
      void syncLanguagePreference(lang);
    },
    [onChangeLanguage, syncLanguagePreference],
  );

  const sendMessageToSessionRef = useRef<
    (text: string, modeOverride?: AssistantMode) => Promise<void>
  >(async () => {});

  const {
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
  } = useVoiceEngine(language, (transcript) => {
    void sendMessageToSessionRef.current(transcript);
  });

  const sendMessage = useCallback(
    async (rawText: string, modeOverride?: AssistantMode) => {
      const text = rawText.trim();
      if (!text) return;

      const {
        language: curLang,
        activeSession: curSession,
        activeMode: curMode,
        autoReadAloud: shouldAutoRead,
        user: curUser,
      } = stateRef.current;

      const t = TRANSLATIONS[curLang];
      const effectiveMode = modeOverride ?? curSession?.mode ?? curMode;

      setChatError(null);
      setVoiceError(null);
      stopAudioPlayback();

      let targetSession = curSession;
      if (!targetSession || modeOverride) {
        targetSession = createConversation(curLang, effectiveMode);
      }

      const userMsg: ChatMessage = {
        id: `msg_${Date.now()}_u`,
        role: 'user',
        text,
        timestamp: Date.now(),
      };

      const updatedMessages = [...targetSession.messages, userMsg];
      const optimisticSession: ConversationSession = {
        ...targetSession,
        language: curLang,
        mode: effectiveMode,
        title: deriveConversationTitle(updatedMessages, curLang, effectiveMode),
        messages: updatedMessages,
        updatedAt: Date.now(),
      };

      setConversations((prev) => upsertConversation(prev, optimisticSession));
      setActiveSessionId(optimisticSession.id);
      setActiveMode(effectiveMode);
      setActiveView('chat');
      setVoiceStatus('thinking');

      if (curUser?.emailVerified) {
        void syncConversationMessageToFirestore({
          userId: curUser.uid,
          convId: optimisticSession.id,
          title: optimisticSession.title,
          language: curLang,
          mode: effectiveMode,
          modelId: 'gemini-3-flash-preview',
          messageCount: updatedMessages.length,
          lastSnippet: text,
          msgId: userMsg.id,
          role: 'user',
          text,
        }).catch(() => {});
      }

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: updatedMessages.map((m) => ({ role: m.role, text: m.text })),
            language: curLang,
            mode: effectiveMode,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          const err = new Error(data?.error || t.apiErrorFallback) as Error & { missingApiKey?: boolean };
          err.missingApiKey = Boolean(data?.missingApiKey);
          throw err;
        }

        const assistantMsg: ChatMessage = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          text: data.reply,
          speechText: data.speechText || stripMarkdownForSpeech(data.reply),
          quickReplies: Array.isArray(data.quickReplies) ? data.quickReplies : [],
          equipmentCards: Array.isArray(data.equipmentCards) ? data.equipmentCards : [],
          safetyNote: data.safetyNote,
          timestamp: Date.now(),
        };

        const finalMessages = [...updatedMessages, assistantMsg];
        const finalSession: ConversationSession = {
          ...optimisticSession,
          title:
            typeof data.titleSuggestion === 'string' && data.titleSuggestion.trim().length > 0
              ? data.titleSuggestion.trim()
              : optimisticSession.title,
          messages: finalMessages,
          updatedAt: Date.now(),
        };

        setConversations((prev) => upsertConversation(prev, finalSession));
        setVoiceStatus('idle');

        if (curUser?.emailVerified) {
          void syncConversationMessageToFirestore({
            userId: curUser.uid,
            convId: finalSession.id,
            title: finalSession.title,
            language: curLang,
            mode: effectiveMode,
            modelId: 'gemini-3-flash-preview',
            messageCount: finalMessages.length,
            lastSnippet: assistantMsg.text,
            msgId: assistantMsg.id,
            role: 'assistant',
            text: assistantMsg.text,
          }).catch(() => {});
        }

        if (shouldAutoRead && assistantMsg.speechText) {
          void speakText(assistantMsg.speechText, curLang, assistantMsg.id);
        }
      } catch (err: unknown) {
        const missingKey =
          typeof err === 'object' && err !== null && 'missingApiKey' in err && Boolean((err as { missingApiKey?: boolean }).missingApiKey);
        setChatError(missingKey && err instanceof Error ? err.message : t.apiErrorFallback);
        setVoiceStatus('idle');
      }
    },
    [setVoiceError, setVoiceStatus, speakText, stopAudioPlayback],
  );

  sendMessageToSessionRef.current = sendMessage;

  const handleRetryLast = useCallback(async () => {
    const {
      activeSession: curSession,
      language: curLang,
      autoReadAloud: shouldAutoRead,
    } = stateRef.current;
    if (!curSession || curSession.messages.length === 0) return;

    const t = TRANSLATIONS[curLang];
    setChatError(null);
    setVoiceStatus('thinking');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: curSession.messages.map((m) => ({ role: m.role, text: m.text })),
          language: curLang,
          mode: curSession.mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const err = new Error(data?.error || t.apiErrorFallback) as Error & { missingApiKey?: boolean };
        err.missingApiKey = Boolean(data?.missingApiKey);
        throw err;
      }

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        text: data.reply,
        speechText: data.speechText || stripMarkdownForSpeech(data.reply),
        quickReplies: Array.isArray(data.quickReplies) ? data.quickReplies : [],
        equipmentCards: Array.isArray(data.equipmentCards) ? data.equipmentCards : [],
        safetyNote: data.safetyNote,
        timestamp: Date.now(),
      };

      const finalSession: ConversationSession = {
        ...curSession,
        title:
          typeof data.titleSuggestion === 'string' && data.titleSuggestion.trim().length > 0
            ? data.titleSuggestion.trim()
            : curSession.title,
        messages: [...curSession.messages, assistantMsg],
        updatedAt: Date.now(),
      };

      setConversations((prev) => upsertConversation(prev, finalSession));
      setVoiceStatus('idle');

      if (shouldAutoRead && assistantMsg.speechText) {
        void speakText(assistantMsg.speechText, curLang, assistantMsg.id);
      }
    } catch (err: unknown) {
      const missingKey =
        typeof err === 'object' && err !== null && 'missingApiKey' in err && Boolean((err as { missingApiKey?: boolean }).missingApiKey);
      setChatError(missingKey && err instanceof Error ? err.message : t.apiErrorFallback);
      setVoiceStatus('idle');
    }
  }, [setVoiceStatus, speakText]);

  const handleMicToggle = useCallback(() => {
    if (voiceStatus === 'listening') {
      stopListening();
    } else if (voiceStatus === 'speaking') {
      stopAudioPlayback();
    } else if (voiceStatus === 'idle' || voiceStatus === 'error') {
      void startListening();
    }
  }, [startListening, stopAudioPlayback, stopListening, voiceStatus]);

  const handleStartMode = useCallback(
    (mode: AssistantMode) => {
      stopAudioPlayback();
      setChatError(null);
      setVoiceError(null);
      const t = TRANSLATIONS[language];
      const greeting =
        mode === 'advisor'
          ? t.greetingAdvisor
          : mode === 'understand'
            ? t.greetingUnderstand
            : mode === 'maintenance'
              ? t.greetingMaintenance
              : t.welcomeSubtitle;

      const session = createConversation(language, mode, greeting);
      setConversations((prev) => upsertConversation(prev, session));
      setActiveSessionId(session.id);
      setActiveMode(mode);
      setActiveView('chat');

      if (autoReadAloud && session.messages[0]) {
        void speakText(session.messages[0].text, language, session.messages[0].id);
      }
    },
    [autoReadAloud, language, setVoiceError, speakText, stopAudioPlayback],
  );

  const handleOpenConversation = useCallback(
    (id: string) => {
      const target = conversations.find((c) => c.id === id);
      if (!target) return;
      stopAudioPlayback();
      setChatError(null);
      setVoiceError(null);
      setActiveSessionId(target.id);
      setActiveMode(target.mode);
      onChangeLanguage(target.language);
      setActiveView('chat');
    },
    [conversations, onChangeLanguage, setVoiceError, stopAudioPlayback],
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => removeConversation(prev, id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setActiveView('home');
      }
    },
    [activeSessionId],
  );

  const handleNavigateHome = useCallback(() => {
    stopAudioPlayback();
    setChatError(null);
    setActiveView('home');
  }, [stopAudioPlayback]);

  const handleNavigateView = useCallback(
    (nextView: WorkspaceView) => {
      stopAudioPlayback();
      setChatError(null);
      setActiveView(nextView);
    },
    [stopAudioPlayback],
  );

  const isFullscreenWebGL = activeView === 'scene3d' || activeView === 'game3d';

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#1A261E] flex flex-col">
      {!isFullscreenWebGL && (
        <TopBar
          language={language}
          onSelectLanguage={handleSelectLanguage}
          activeView={activeView}
          activeMode={activeMode}
          onNavigateHome={handleNavigateHome}
          onStartMode={handleStartMode}
          onNavigateView={handleNavigateView}
        />
      )}

      {activeView === 'chat' && activeSession ? (
        <ConversationView
          session={activeSession}
          language={language}
          voiceStatus={voiceStatus}
          liveCaption={liveCaption}
          voiceError={voiceError}
          chatError={chatError}
          speakingMessageId={speakingMessageId}
          autoReadAloud={autoReadAloud}
          onToggleAutoRead={() => {
            if (autoReadAloud) stopAudioPlayback();
            setAutoReadAloud((v) => !v);
          }}
          onBackHome={handleNavigateHome}
          onNewConversation={() => handleStartMode(activeSession.mode)}
          onMicToggle={handleMicToggle}
          onSendText={(txt) => void sendMessage(txt)}
          onRetryLast={() => void handleRetryLast()}
          onSpeakMessage={(txt, msgId) => void speakText(txt, language, msgId)}
          onStopSpeaking={stopAudioPlayback}
        />
      ) : activeView === 'chatbot' ? (
        <SpecialistChatbotView language={language} onBackHome={handleNavigateHome} />
      ) : activeView === 'live' ? (
        <LiveVoiceView language={language} onBackHome={handleNavigateHome} />
      ) : activeView === 'studio' ? (
        <MediaStudioView onBackHome={handleNavigateHome} />
      ) : activeView === 'scene3d' ? (
        <Scene3DView onBackHome={handleNavigateHome} />
      ) : activeView === 'game3d' ? (
        <HarvestGameView
          autoStart={initialRoute.autostartGame}
          onExitGame={handleNavigateHome}
        />
      ) : (
        <HomeView
          language={language}
          onSelectLanguage={handleSelectLanguage}
          voiceStatus={voiceStatus}
          liveCaption={liveCaption}
          voiceError={voiceError}
          onMicToggle={handleMicToggle}
          onSendText={(txt, mode) => void sendMessage(txt, mode)}
          onStartMode={handleStartMode}
          onNavigateView={handleNavigateView}
          recentConversations={conversations}
          onOpenConversation={handleOpenConversation}
          onDeleteConversation={handleDeleteConversation}
        />
      )}
    </div>
  );
}

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>(getInitialLanguage);

  return (
    <FirebaseProvider preferredLanguage={language}>
      <FarmVoiceWorkspace language={language} onChangeLanguage={setLanguage} />
    </FirebaseProvider>
  );
}
