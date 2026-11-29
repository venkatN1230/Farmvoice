import { LogIn, LogOut, Sprout } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import type { AssistantMode, LanguageCode, WorkspaceView } from '../types';
import { LANGUAGES, TRANSLATIONS } from '../utils/farmvoice';

interface TopBarProps {
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  activeView: WorkspaceView;
  activeMode: AssistantMode;
  onNavigateHome: () => void;
  onStartMode: (mode: AssistantMode) => void;
  onNavigateView: (view: WorkspaceView) => void;
}

export function TopBar({
  language,
  onSelectLanguage,
  activeView,
  activeMode,
  onNavigateHome,
  onStartMode,
  onNavigateView,
}: TopBarProps) {
  const t = TRANSLATIONS[language];
  const { user, authReady, authBusy, authError, signInWithGoogle, signOutUser } = useFirebase();

  const navLinkClass = (isActive: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] rounded-xs ${
      isActive
        ? 'border-[#1B5E3A] text-[#14482C]'
        : 'border-transparent text-[#526056] hover:text-[#1A261E]'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-[#F7F8F5]/95 backdrop-blur-md border-b border-[#E2E8DF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] rounded-lg px-1 py-1"
        >
          <span className="w-8 h-8 rounded-lg bg-[#1B5E3A] text-white flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-[#1A261E]">{t.appName}</span>
        </button>

        <nav className="hidden lg:flex items-center gap-5 overflow-x-auto" aria-label="Primary">
          <button
            type="button"
            onClick={onNavigateHome}
            className={navLinkClass(activeView === 'home')}
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={() => onStartMode('advisor')}
            className={navLinkClass(activeView === 'chat' && activeMode === 'advisor')}
          >
            {t.navAdvisor}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('chatbot')}
            className={navLinkClass(activeView === 'chatbot')}
          >
            Specialist AI
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('live')}
            className={navLinkClass(activeView === 'live')}
          >
            Live Voice
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('studio')}
            className={navLinkClass(activeView === 'studio')}
          >
            Visual Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('scene3d')}
            className={navLinkClass(activeView === 'scene3d')}
          >
            3D Machine
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('game3d')}
            className={navLinkClass(activeView === 'game3d')}
          >
            Harvest 3D
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="header-language-select" className="sr-only">
            Language
          </label>
          <select
            id="header-language-select"
            value={language}
            onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
            className="min-h-[38px] max-w-[132px] sm:max-w-[175px] px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium bg-white text-[#1A261E] border border-[#D4DDD0] rounded-lg hover:border-[#1B5E3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3A] cursor-pointer truncate"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName} ({lang.englishName})
              </option>
            ))}
          </select>

          {authReady && (
            user ? (
              <div className="flex items-center gap-1.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Farmer profile'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-[#C6D5C0] object-cover"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-[#1B5E3A] text-white text-xs font-bold flex items-center justify-center">
                    {(user.displayName || user.email || 'F').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline text-xs font-medium text-[#1A261E] max-w-[100px] truncate">
                  {user.displayName || user.email?.split('@')[0]}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  disabled={authBusy}
                  aria-label="Sign out"
                  title="Sign out"
                  className="min-h-[38px] px-2.5 rounded-lg border border-[#D4DDD0] bg-white text-[#526056] hover:text-[#B91C1C] hover:border-[#FCA5A5] transition-colors flex items-center gap-1 text-xs font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle(language)}
                disabled={authBusy}
                className="min-h-[38px] px-3 rounded-lg bg-[#1B5E3A] hover:bg-[#14482C] text-white text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{authBusy ? 'Signing in...' : 'Sign in'}</span>
              </button>
            )
          )}
        </div>
      </div>

      {authError && (
        <div className="bg-[#FEF3C7] border-t border-[#FDE68A] px-4 py-1.5 text-xs text-[#92400E] text-center">
          {authError}
        </div>
      )}
    </header>
  );
}
