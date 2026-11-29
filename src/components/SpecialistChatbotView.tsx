import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Cpu,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useFirebase } from '../contexts/FirebaseContext';
import { syncConversationMessageToFirestore } from '../lib/firebase';
import type {
  ChatbotRoleId,
  GeminiChatModelId,
  LanguageCode,
  SpecialistMessage,
  SpecialistSession,
} from '../types';
import {
  GEMINI_CHAT_MODELS,
  SPECIALIST_ROLES,
  getSpecialistRole,
  isPaidTierGeminiModel,
} from '../utils/chatbotModels';

const SPECIALIST_STORAGE_KEY = 'farmvoice_specialist_sessions_v1';

function loadSessions(): SpecialistSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SPECIALIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SpecialistChatbotView({
  language,
  onBackHome,
}: {
  language: LanguageCode;
  onBackHome: () => void;
}) {
  const { user } = useFirebase();
  const [sessions, setSessions] = useState<SpecialistSession[]>(loadSessions);
  const [activeId, setActiveId] = useState<string | null>(() => loadSessions()[0]?.id ?? null);
  const [selectedRole, setSelectedRole] = useState<ChatbotRoleId>('agronomist');
  const [selectedModel, setSelectedModel] = useState<GeminiChatModelId>('gemini-4-hydrogen');
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsBillingHint, setNeedsBillingHint] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const activeSession = sessions.find((s) => s.id === activeId) ?? null;

  useEffect(() => {
    try {
      window.localStorage.setItem(SPECIALIST_STORAGE_KEY, JSON.stringify(sessions.slice(0, 20)));
    } catch {
      // Ignore quota errors
    }
  }, [sessions]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession?.messages.length, isSending]);

  const roleConfig = getSpecialistRole(activeSession?.roleId ?? selectedRole);

  const startNewChat = (roleId: ChatbotRoleId = selectedRole, modelId: GeminiChatModelId = selectedModel) => {
    const id = `spec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next: SpecialistSession = {
      id,
      title: `${getSpecialistRole(roleId).label}`,
      roleId,
      modelId,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSessions((prev) => [next, ...prev]);
    setActiveId(id);
    setSelectedRole(roleId);
    setSelectedModel(modelId);
    setErrorMsg(null);
    setNeedsBillingHint(false);
  };

  const handleRoleSwitch = (roleId: ChatbotRoleId) => {
    setSelectedRole(roleId);
    const defaultM = getSpecialistRole(roleId).defaultModel;
    // Keep current non-paid model or switch if desired, letting user see role's recommended model
    setSelectedModel(defaultM);
    if (activeSession && activeSession.messages.length === 0) {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, roleId, modelId: defaultM, title: getSpecialistRole(roleId).label }
            : s,
        ),
      );
    }
  };

  const handleModelSwitch = (modelId: GeminiChatModelId) => {
    setSelectedModel(modelId);
    setErrorMsg(null);
    setNeedsBillingHint(false);
    if (activeSession) {
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? { ...s, modelId } : s)),
      );
    }
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    let session = activeSession;
    if (!session) {
      const id = `spec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      session = {
        id,
        title: text.slice(0, 48),
        roleId: selectedRole,
        modelId: selectedModel,
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setSessions((prev) => [session!, ...prev]);
      setActiveId(id);
    }

    const effectiveRole = session.roleId;
    const effectiveModel = selectedModel;

    const userMsg: SpecialistMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: Date.now(),
    };

    const nextMessages = [...session.messages, userMsg];
    const nextTitle =
      session.messages.length === 0 ? text.slice(0, 48) : session.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === session!.id
          ? { ...s, title: nextTitle, modelId: effectiveModel, messages: nextMessages, updatedAt: Date.now() }
          : s,
      ),
    );
    setDraft('');
    setErrorMsg(null);
    setNeedsBillingHint(false);
    setIsSending(true);

    if (user?.emailVerified) {
      void syncConversationMessageToFirestore({
        userId: user.uid,
        convId: session.id,
        title: nextTitle,
        language,
        mode: `specialist_${effectiveRole}`,
        modelId: effectiveModel,
        messageCount: nextMessages.length,
        lastSnippet: text,
        msgId: userMsg.id,
        role: 'user',
        text,
      }).catch(() => {});
    }

    try {
      const res = await fetch('/api/specialist-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          roleId: effectiveRole,
          modelId: effectiveModel,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNeedsBillingHint(Boolean(data?.requiresBillingKey));
        throw new Error(data?.error || 'Unable to generate specialist response.');
      }

      const aiMsg: SpecialistMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        modelUsed: effectiveModel,
        timestamp: Date.now(),
      };

      const completed = [...nextMessages, aiMsg];
      setSessions((prev) =>
        prev.map((s) =>
          s.id === session!.id
            ? { ...s, messages: completed, updatedAt: Date.now() }
            : s,
        ),
      );

      if (user?.emailVerified) {
        void syncConversationMessageToFirestore({
          userId: user.uid,
          convId: session.id,
          title: nextTitle,
          language,
          mode: `specialist_${effectiveRole}`,
          modelId: effectiveModel,
          messageCount: completed.length,
          lastSnippet: aiMsg.text,
          msgId: aiMsg.id,
          role: 'assistant',
          text: aiMsg.text,
          modelUsed: effectiveModel,
        }).catch(() => {});
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#DCE4D8] hover:border-[#1B5E3A] text-sm font-medium text-[#1A261E] flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-[#1A261E] truncate">
              Specialist AI Advisor Chat
            </h1>
            <p className="text-xs sm:text-sm text-[#526056] truncate">
              Multi-turn agricultural reasoning with selectable Gemini 4 & 3.1 models
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => startNewChat()}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1B5E3A] text-white text-sm font-medium hover:bg-[#14482C] flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Thread</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Specialist Role, Model Selector & Thread History */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Specialist Role Selector */}
          <section className="bg-white rounded-2xl border border-[#DCE4D8] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A261E]">
              <Bot className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <h2>Specialist Role</h2>
            </div>
            <div className="space-y-2">
              {SPECIALIST_ROLES.map((r) => {
                const active = (activeSession?.roleId ?? selectedRole) === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSwitch(r.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#EEF3EC] border-[#1B5E3A]'
                        : 'bg-[#F7F8F5] border-[#E2E8DF] hover:border-[#1B5E3A]/60'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#1A261E]">{r.label}</p>
                    <p className="text-xs text-[#526056] mt-0.5 leading-snug">{r.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Gemini Model Picker */}
          <section className="bg-white rounded-2xl border border-[#DCE4D8] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A261E]">
              <Cpu className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <h2>Gemini Model</h2>
            </div>
            <div className="space-y-2">
              {GEMINI_CHAT_MODELS.map((m) => {
                const isSelected = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModelSwitch(m.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-[#1B5E3A] text-white border-[#1B5E3A]'
                        : 'bg-[#F7F8F5] text-[#1A261E] border-[#E2E8DF] hover:border-[#1B5E3A]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{m.label}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          isSelected ? 'text-[#D6E8DC]' : 'text-[#526056]'
                        }`}
                      >
                        {m.tierLabel}
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1 leading-snug ${
                        isSelected ? 'text-[#E7F2EA]' : 'text-[#526056]'
                      }`}
                    >
                      {m.description}
                    </p>
                  </button>
                );
              })}
            </div>
            {isPaidTierGeminiModel(selectedModel) && (
              <p className="text-xs text-[#78350F] bg-[#FEF3C7] border border-[#FDE68A] rounded-xl px-3 py-2">
                {selectedModel} uses billing-tier quota if enabled in Settings &gt; Secrets. Switch to Gemini 4 Hydrogen anytime for standard quota.
              </p>
            )}
          </section>

          {/* Saved Conversation History */}
          <section className="bg-white rounded-2xl border border-[#DCE4D8] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#1A261E]">Recent Threads</h2>
            {sessions.length === 0 ? (
              <p className="text-xs text-[#526056]">Your specialist threads appear here.</p>
            ) : (
              <ul className="divide-y divide-[#E6ECE4]">
                {sessions.slice(0, 8).map((s) => (
                  <li key={s.id} className="py-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(s.id);
                        setSelectedRole(s.roleId);
                        setSelectedModel(s.modelId);
                        setErrorMsg(null);
                      }}
                      className={`flex-1 text-left px-2 py-1.5 rounded-lg text-sm transition-colors ${
                        s.id === activeId
                          ? 'bg-[#EEF3EC] font-semibold text-[#14482C]'
                          : 'text-[#1A261E] hover:bg-[#F4F7F2]'
                      }`}
                    >
                      <p className="line-clamp-1">{s.title}</p>
                      <p className="text-[11px] text-[#526056] mt-0.5">
                        {getSpecialistRole(s.roleId).label} · {s.messages.length} msgs
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete thread ${s.title}`}
                      onClick={() => {
                        setSessions((prev) => prev.filter((item) => item.id !== s.id));
                        if (activeId === s.id) setActiveId(null);
                      }}
                      className="p-2 text-[#6B7A6F] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        {/* Main Chat Thread */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#DCE4D8] flex flex-col min-h-[560px] max-h-[78vh]">
          <div className="px-5 py-3.5 border-b border-[#E6ECE4] flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1A261E]">{roleConfig.label}</p>
              <p className="text-xs text-[#526056]">Active Model: {selectedModel}</p>
            </div>
            {user && (
              <span className="text-xs text-[#1B5E3A] font-medium">
                Cloud Sync Active
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {(!activeSession || activeSession.messages.length === 0) && (
              <div className="py-8 space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[#1B5E3A] font-semibold text-sm">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Ask {roleConfig.label}</span>
                  </div>
                  <p className="text-sm text-[#526056] max-w-xl leading-relaxed">
                    {roleConfig.subtitle} Pick a starter prompt or ask your own question below.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {roleConfig.starterPrompts.map((promptText, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void sendMessage(promptText)}
                      className="text-left p-3.5 rounded-xl bg-[#F7F8F5] border border-[#DCE4D8] hover:border-[#1B5E3A] text-sm text-[#1A261E] transition-colors"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeSession?.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#1B5E3A] text-white'
                      : 'bg-[#F7F8F5] border border-[#DCE4D8] text-[#1A261E]'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.modelUsed && (
                  <span className="text-[11px] text-[#6B7A6F] mt-1 px-1">
                    {msg.modelUsed}
                  </span>
                )}
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="bg-[#F7F8F5] border border-[#DCE4D8] rounded-2xl px-4 py-2.5 text-sm text-[#526056]">
                  Generating response with {selectedModel}...
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5 text-sm text-[#78350F] space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
                  <span>{errorMsg}</span>
                </div>
                {needsBillingHint && selectedModel !== 'gemini-4-hydrogen' && (
                  <button
                    type="button"
                    onClick={() => handleModelSwitch('gemini-4-hydrogen')}
                    className="px-3 py-1.5 rounded-lg bg-[#1B5E3A] text-white text-xs font-medium hover:bg-[#14482C]"
                  >
                    Switch to Gemini 4 Hydrogen
                  </button>
                )}
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-[#E6ECE4] flex items-center gap-2.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message ${roleConfig.label}...`}
              disabled={isSending}
              className="flex-1 min-w-0 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D4DDD0] text-sm text-[#1A261E] focus:outline-none focus:border-[#1B5E3A]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || isSending}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1B5E3A] text-white text-sm font-medium hover:bg-[#14482C] disabled:opacity-45 flex items-center gap-1.5 shrink-0"
            >
              <span>Send</span>
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
