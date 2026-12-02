import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { loadPreferences } from '@/lib/storage';
import type { LockScreenPrivacy } from '@/types/session';

export type NotificationKind = 'recovery' | 'credit' | 'request';

function easProjectId() {
  const id = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  return typeof id === 'string' ? id : undefined;
}

async function upsertPushToken(token: string, lockScreenPrivacy: LockScreenPrivacy) {
  if (!isSupabaseConfigured()) return;

  const client = getSupabase();
  const { data } = await client.auth.getUser();
  if (!data.user) return;

  const { error } = await client.from('push_tokens').upsert({
    user_id: data.user.id,
    token,
    platform: Platform.OS,
    lock_screen_privacy: lockScreenPrivacy,
    updated_at: new Date().toISOString(),
  });
  if (error && !error.message.toLowerCase().includes('does not exist')) {
    // Token still works locally; server table may not be migrated yet.
  }
}

export async function syncPushPrivacy(lockScreenPrivacy: LockScreenPrivacy) {
  if (!isSupabaseConfigured()) return;

  const client = getSupabase();
  const { data } = await client.auth.getUser();
  if (!data.user) return;

  await client
    .from('push_tokens')
    .update({
      lock_screen_privacy: lockScreenPrivacy,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', data.user.id);
}

const CHANNELS = {
  recovery: 'owevia-recoveries',
  credit: 'owevia-credits',
  request: 'owevia-requests',
} as const;

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch {
  // Expo Go does not fully support the notifications native module.
}

export function buildNotificationContent(
  kind: NotificationKind,
  privacy: LockScreenPrivacy,
  details: { amount?: number; days?: number },
) {
  if (privacy === 'hidden') {
    return {
      title: 'OWEVIA',
      body: 'You have a new account update.',
    };
  }

  if (privacy === 'generic') {
    if (kind === 'recovery') {
      return { title: 'OWEVIA', body: 'OWEVIA found a potential recovery.' };
    }
    if (kind === 'credit') {
      return { title: 'OWEVIA', body: 'A credit is expiring soon.' };
    }
    return { title: 'OWEVIA', body: 'Your recovery request needs attention.' };
  }

  if (kind === 'recovery') {
    if (details.amount == null) {
      return { title: 'OWEVIA', body: 'OWEVIA found a potential recovery.' };
    }
    return { title: 'OWEVIA', body: `OWEVIA found a potential $${details.amount} recovery.` };
  }
  if (kind === 'credit') {
    if (details.amount == null || details.days == null) {
      return { title: 'OWEVIA', body: 'A credit is expiring soon.' };
    }
    return { title: 'OWEVIA', body: `Your $${details.amount} credit expires in ${details.days} days.` };
  }
  return { title: 'OWEVIA', body: 'Your recovery request needs attention.' };
}

export async function ensureNotificationChannels() {
  if (Platform.OS !== 'android') return;

  await Promise.all([
    Notifications.setNotificationChannelAsync(CHANNELS.recovery, {
      name: 'Recoveries',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 80, 180],
      lightColor: '#1E6BFF',
    }),
    Notifications.setNotificationChannelAsync(CHANNELS.credit, {
      name: 'Expiring credits',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 140],
      lightColor: '#3EE0A0',
    }),
    Notifications.setNotificationChannelAsync(CHANNELS.request, {
      name: 'Recovery requests',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 80, 200],
      lightColor: '#F5B84C',
    }),
  ]);
}

export async function registerPushToken(lockScreenPrivacy?: LockScreenPrivacy) {
  await ensureNotificationChannels();

  if (!Device.isDevice) {
    return { token: null, reason: 'simulator' as const };
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') {
    return { token: null, reason: 'denied' as const };
  }

  const projectId = easProjectId();
  if (!projectId) {
    return { token: null, reason: 'unavailable' as const };
  }

  if (Platform.OS === 'android') {
    await Notifications.getDevicePushTokenAsync().catch(() => null);
  }

  try {
    const privacy = lockScreenPrivacy ?? (await loadPreferences()).lockScreenPrivacy;
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    await upsertPushToken(token.data, privacy);
    return { token: token.data, reason: 'ok' as const };
  } catch {
    return { token: null, reason: 'unavailable' as const };
  }
}

export async function sendLocalNotification(
  kind: NotificationKind,
  privacy: LockScreenPrivacy,
  details: { amount?: number; days?: number; url?: string } = {},
) {
  await ensureNotificationChannels();
  const content = buildNotificationContent(kind, privacy, details);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: content.title,
      body: content.body,
      data: {
        kind,
        url: details.url ?? defaultUrl(kind),
        privacy,
      },
      ...(Platform.OS === 'android' ? { channelId: CHANNELS[kind] } : null),
    },
    trigger: null,
  });
}

function defaultUrl(kind: NotificationKind) {
  if (kind === 'recovery') return '/(app)/(tabs)/recoveries';
  if (kind === 'credit') return '/(app)/(tabs)/credits';
  return '/(app)/(tabs)/activity';
}

export function getChannelId(kind: NotificationKind) {
  return CHANNELS[kind];
}
