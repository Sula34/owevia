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

export const PLUS_PRICE_MONTHLY = '$9.99';
export const PLUS_PRICE_YEARLY = '$79.99';
export const PRO_PRICE_MONTHLY = '$19.99';
export const PRO_PRICE_YEARLY = '$149.99';

export function resolvePlan(plan: string | null | undefined, plusExpiresAt: string | null | undefined): PlanId {
  if (plan !== 'plus' && plan !== 'pro') return 'free';
  if (plusExpiresAt && Date.parse(plusExpiresAt) < Date.now()) return 'free';
  return plan;
}

export function nextScanAt(lastCompletedAt: string | null | undefined, plan: PlanId): string | null {
  const days = PLAN_LIMITS[plan].scanCooldownDays;
  if (!days || !lastCompletedAt) return null;
  const next = new Date(lastCompletedAt);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString();
}

export function canScanNow(lastCompletedAt: string | null | undefined, plan: PlanId): boolean {
  const next = nextScanAt(lastCompletedAt, plan);
  return !next || Date.now() >= Date.parse(next);
}

export function planLabel(plan: PlanId) {
  if (plan === 'pro') return 'OWEVIA Pro';
  if (plan === 'plus') return 'OWEVIA Plus';
  return 'Free';
}

export function planSummary(plan: PlanId) {
  const limits = PLAN_LIMITS[plan];
  const scans = limits.scanCooldownDays
    ? `1 scan every ${limits.scanCooldownDays} days`
    : 'Unlimited scans';
  const lookback = limits.lookbackDays >= 365
    ? `${Math.round(limits.lookbackDays / 365)}-year lookback`
    : `${limits.lookbackDays}-day lookback`;
  const mailboxes = limits.maxMailboxes === 1 ? '1 Gmail account' : `${limits.maxMailboxes} Gmail accounts`;
  return `${scans} · ${lookback} · ${mailboxes}`;
}
