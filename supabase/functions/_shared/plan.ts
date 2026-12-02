import { serviceClient } from './supabase.ts';

export type PlanId = 'free' | 'plus' | 'pro';

export const PLAN_LIMITS = {
  free: {
    maxMailboxes: 1,
    scanCooldownDays: 7,
    maxMessages: 40,
    lookbackDays: 90,
    chatPerDay: 15,
  },
  plus: {
    maxMailboxes: 2,
    scanCooldownDays: 0,
    maxMessages: 120,
    lookbackDays: 730,
    chatPerDay: 60,
  },
  pro: {
    maxMailboxes: 3,
    scanCooldownDays: 0,
    maxMessages: 200,
    lookbackDays: 730,
    chatPerDay: 120,
  },
} as const;

export function resolvePlan(plan: string | null | undefined, plusExpiresAt: string | null | undefined): PlanId {
  if (plan !== 'plus' && plan !== 'pro') return 'free';
  if (plusExpiresAt && Date.parse(plusExpiresAt) < Date.now()) return 'free';
  return plan;
}

export async function loadUserPlan(admin: ReturnType<typeof serviceClient>, userId: string): Promise<PlanId> {
  const { data, error } = await admin
    .from('user_plans')
    .select('plan, plus_expires_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return 'free';
  return resolvePlan(data.plan, data.plus_expires_at ?? null);
}

export function nextScanDate(lastCompletedAt: string, cooldownDays: number) {
  const next = new Date(lastCompletedAt);
  next.setUTCDate(next.getUTCDate() + cooldownDays);
  return next;
}
