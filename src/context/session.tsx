import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { userFromSupabase } from '@/lib/auth';
import { registerPushToken, syncPushPrivacy } from '@/lib/notifications';
import {
  loadPreferences,
  saveLockScreenPrivacy,
  setIntroComplete,
  setOnboardingComplete,
} from '@/lib/storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { LockScreenPrivacy, SessionSnapshot, User } from '@/types/session';

type SessionContextValue = SessionSnapshot & {
  ready: boolean;
  completeIntro: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  signIn: (user: User) => Promise<void>;
  signOut: () => Promise<void>;
  setPrivacy: (value: LockScreenPrivacy) => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

const empty: SessionSnapshot = {
  hasCompletedIntro: false,
  hasCompletedOnboarding: false,
  user: null,
  lockScreenPrivacy: 'generic',
};

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(empty);

  useEffect(() => {
    let mounted = true;

    const applyUser = (user: User | null) => {
      if (mounted) {
        setSnapshot((current) => ({ ...current, user }));
      }
    };

    void (async () => {
      const preferences = await loadPreferences();
      if (!mounted) return;
      setSnapshot((current) => ({ ...current, ...preferences }));

      if (isSupabaseConfigured() && supabase) {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        applyUser(data.session?.user ? userFromSupabase(data.session.user) : null);
      } else {
        applyUser(null);
      }

      if (mounted) setReady(true);
      if (mounted && isSupabaseConfigured()) {
        void registerPushToken();
      }
    })();

    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user ? userFromSupabase(session.user) : null);
      if (session?.user && isSupabaseConfigured()) {
        void registerPushToken();
      }
    });

    return () => {
      mounted = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, []);

  const completeIntro = useCallback(async () => {
    await setIntroComplete();
    setSnapshot((current) => ({ ...current, hasCompletedIntro: true }));
  }, []);

  const completeOnboarding = useCallback(async () => {
    await setOnboardingComplete();
    setSnapshot((current) => ({ ...current, hasCompletedOnboarding: true }));
  }, []);

  const signIn = useCallback(async (user: User) => {
    setSnapshot((current) => ({ ...current, user }));
    if (isSupabaseConfigured()) {
      void registerPushToken();
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSnapshot((current) => ({ ...current, user: null }));
  }, []);

  const setPrivacy = useCallback(async (lockScreenPrivacy: LockScreenPrivacy) => {
    await saveLockScreenPrivacy(lockScreenPrivacy);
    setSnapshot((current) => ({ ...current, lockScreenPrivacy }));
    void syncPushPrivacy(lockScreenPrivacy);
  }, []);

  const value = useMemo(
    () => ({
      ...snapshot,
      ready,
      completeIntro,
      completeOnboarding,
      signIn,
      signOut,
      setPrivacy,
    }),
    [completeIntro, completeOnboarding, ready, setPrivacy, signIn, signOut, snapshot],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return value;
}

export function getLandingHref(_session: SessionSnapshot) {
  return '/intro' as const;
}

export function getPostIntroHref(session: SessionSnapshot) {
  if (!session.hasCompletedOnboarding) return '/onboarding' as const;
  if (!session.user) return '/auth' as const;
  return '/(app)/(tabs)' as const;
}
