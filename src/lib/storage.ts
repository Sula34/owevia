import AsyncStorage from '@react-native-async-storage/async-storage';

import type { LockScreenPrivacy } from '@/types/session';

const KEYS = {
  intro: 'owevia.hasCompletedIntro.v5',
  onboarding: 'owevia.hasCompletedOnboarding.v3',
  privacy: 'owevia.lockScreenPrivacy',
  firstRunGuide: 'owevia.hasSeenFirstRunGuide.v1',
} as const;

async function read(key: string) {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function write(key: string, value: string | null) {
  if (value == null) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

export async function loadPreferences() {
  const [intro, onboarding, privacy] = await Promise.all([
    read(KEYS.intro),
    read(KEYS.onboarding),
    read(KEYS.privacy),
  ]);

  const lockScreenPrivacy: LockScreenPrivacy =
    privacy === 'hidden' || privacy === 'detailed' || privacy === 'generic' ? privacy : 'generic';

  return {
    hasCompletedIntro: intro === 'true',
    hasCompletedOnboarding: onboarding === 'true',
    lockScreenPrivacy,
  };
}

export async function setIntroComplete() {
  await write(KEYS.intro, 'true');
}

export async function setOnboardingComplete() {
  await write(KEYS.onboarding, 'true');
}

export async function saveLockScreenPrivacy(value: LockScreenPrivacy) {
  await write(KEYS.privacy, value);
}

export async function hasSeenFirstRunGuide() {
  return (await read(KEYS.firstRunGuide)) === 'true';
}

export async function dismissFirstRunGuide() {
  await write(KEYS.firstRunGuide, 'true');
}
