import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { auth, ensureUserProfile, googleAuthProvider } from '../lib/firebase';
import type { LanguageCode } from '../types';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  getIdToken: () => Promise<string | null>;
  signInWithGoogle: (preferredLanguage?: LanguageCode) => Promise<void>;
  signOutUser: () => Promise<void>;
  syncLanguagePreference: (lang: LanguageCode) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({
  preferredLanguage,
  children,
}: {
  preferredLanguage: LanguageCode;
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const tokenMemoryRef = useRef<string | null>(null);
  const langRef = useRef<LanguageCode>(preferredLanguage);
  langRef.current = preferredLanguage;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          tokenMemoryRef.current = await nextUser.getIdToken();
          await ensureUserProfile(nextUser, langRef.current);
        } catch (err) {
          console.error('Auth profile sync note:', err);
        }
      } else {
        tokenMemoryRef.current = null;
      }
    });
    return () => unsubscribe();
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      const fresh = await auth.currentUser.getIdToken();
      tokenMemoryRef.current = fresh;
      return fresh;
    } catch {
      return tokenMemoryRef.current;
    }
  }, []);

  const signInWithGoogle = useCallback(async (langOverride?: LanguageCode) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user) {
        tokenMemoryRef.current = await result.user.getIdToken();
        await ensureUserProfile(result.user, langOverride ?? langRef.current);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      tokenMemoryRef.current = null;
      await signOut(auth);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-Out failed.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const syncLanguagePreference = useCallback(
    async (lang: LanguageCode) => {
      if (!auth.currentUser) return;
      try {
        await ensureUserProfile(auth.currentUser, lang);
      } catch {
        // Non-blocking preference sync
      }
    },
    [],
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authError,
        getIdToken,
        signInWithGoogle,
        signOutUser,
        syncLanguagePreference,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
