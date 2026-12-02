export type AuthProvider = 'apple' | 'google' | 'email';

export type User = {
  id: string;
  name: string;
  email: string;
  provider: AuthProvider;
};

export type LockScreenPrivacy = 'hidden' | 'generic' | 'detailed';

export type SessionSnapshot = {
  hasCompletedIntro: boolean;
  hasCompletedOnboarding: boolean;
  user: User | null;
  lockScreenPrivacy: LockScreenPrivacy;
};
