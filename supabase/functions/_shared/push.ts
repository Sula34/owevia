import type { Admin } from './supabase.ts';

export type PushKind = 'recovery' | 'credit' | 'request' | 'scan' | 'subscription';
export type LockScreenPrivacy = 'hidden' | 'generic' | 'detailed';

type PushDetails = {
  amount?: number | null;
  days?: number | null;
  count?: number;
  messagesExamined?: number;
  planLabel?: string;
};

export function buildPushMessage(kind: PushKind, privacy: LockScreenPrivacy, details: PushDetails = {}) {
  if (privacy === 'hidden') {
    return {
      title: 'OWEVIA',
      body: 'You have a new account update.',
      data: { kind, url: defaultUrl(kind) },
    };
  }

  if (kind === 'recovery') {
    if (privacy === 'generic' || details.amount == null) {
      const count = details.count ?? 1;
      return {
        title: 'OWEVIA',
        body:
          count > 1
            ? `OWEVIA found ${count} potential recoveries in your latest scan.`
            : 'OWEVIA found a potential recovery.',
        data: { kind, url: '/(app)/(tabs)/recoveries' },
      };
    }
    return {
      title: 'OWEVIA',
      body: `OWEVIA found a potential $${Math.round(details.amount)} recovery.`,
      data: { kind, url: '/(app)/(tabs)/recoveries' },
    };
  }

  if (kind === 'scan') {
    const examined = details.messagesExamined ?? 0;
    const messageWord = examined === 1 ? 'message' : 'messages';
    return {
      title: 'OWEVIA',
      body: `Scan complete. Checked ${examined} ${messageWord}; no new opportunities this time.`,
      data: { kind, url: '/(app)/(tabs)' },
    };
  }

  if (kind === 'subscription') {
    return {
      title: 'OWEVIA',
      body: details.planLabel
        ? `Your ${details.planLabel} plan is active.`
        : 'Your OWEVIA plan is active.',
      data: { kind, url: '/settings/plan' },
    };
  }

  if (kind === 'credit') {
    if (privacy === 'generic' || details.amount == null || details.days == null) {
      return {
        title: 'OWEVIA',
        body: 'A credit is expiring soon.',
        data: { kind, url: '/(app)/(tabs)/credits' },
      };
    }
    return {
      title: 'OWEVIA',
      body: `Your $${Math.round(details.amount)} credit expires in ${details.days} days.`,
      data: { kind, url: '/(app)/(tabs)/credits' },
    };
  }

  return {
    title: 'OWEVIA',
    body: 'Your recovery request needs attention.',
    data: { kind, url: '/(app)/(tabs)/activity' },
  };
}

function defaultUrl(kind: PushKind) {
  if (kind === 'recovery') return '/(app)/(tabs)/recoveries';
  if (kind === 'credit') return '/(app)/(tabs)/credits';
  if (kind === 'subscription') return '/settings/plan';
  if (kind === 'scan') return '/(app)/(tabs)';
  return '/(app)/(tabs)/activity';
}

async function loadPushTarget(admin: Admin, userId: string) {
  const { data, error } = await admin
    .from('push_tokens')
    .select('token, lock_screen_privacy')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data?.token) return null;
  const privacy = data.lock_screen_privacy as LockScreenPrivacy;
  return {
    token: data.token,
    privacy: privacy === 'hidden' || privacy === 'detailed' ? privacy : 'generic',
  };
}

export async function sendUserPush(
  admin: Admin,
  userId: string,
  kind: PushKind,
  details: PushDetails = {},
) {
  const target = await loadPushTarget(admin, userId);
  if (!target) return false;

  const message = buildPushMessage(kind, target.privacy, details);
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: target.token,
      title: message.title,
      body: message.body,
      data: message.data,
      sound: 'default',
      priority: 'high',
      channelId: kind === 'recovery' || kind === 'request' ? 'owevia-recoveries' : 'default',
    }),
  });

  if (!response.ok) return false;
  const json = (await response.json()) as { data?: { status?: string }[] };
  const status = json.data?.[0]?.status;
  return status === 'ok';
}
