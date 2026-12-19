import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import { getAuthErrorMessage, isGoogleSession, restoreGoogleSession } from '../services/auth';

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    let authStateChanged = false;
    let unsubscribe: (() => void) | undefined;
    async function restoreSession() {
      try {
        const supabase = getSupabaseClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
          if (event !== 'INITIAL_SESSION') authStateChanged = true;
          if (active) setSession(isGoogleSession(nextSession) ? nextSession : null);
        });
        unsubscribe = () => subscription.unsubscribe();

        const restoredSession = await restoreGoogleSession();
        // A sign-out or token refresh during restoration takes precedence over the saved snapshot.
        if (active && !authStateChanged) setSession(restoredSession);
      } catch (cause) {
        if (active) {
          setSession(null);
          setError(getAuthErrorMessage(cause));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [attempt]);

  const value = useMemo(() => ({ session, loading, error, retry }), [session, loading, error, retry]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
