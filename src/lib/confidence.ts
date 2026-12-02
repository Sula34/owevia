import type { Opportunity } from '@/types/recovery';

export type ConfidenceLevel = 'high' | 'medium' | 'needs_review' | 'unable';

export function confidenceForOpportunity(item: Opportunity): ConfidenceLevel {
  const { evidence } = item;
  const hasAmount = evidence.purchaseAmount != null || item.potentialAmount != null;
  const hasOrder = Boolean(evidence.orderReference);
  const hasDate = Boolean(evidence.purchaseDate);
  const messages = evidence.sourceMessageIds?.length ?? 0;

  if (item.potentialAmount == null && !hasAmount) return 'unable';
  if (hasAmount && hasOrder && messages >= 1 && (hasDate || messages >= 2)) return 'high';
  if (hasAmount && messages >= 1) return 'medium';
  return 'needs_review';
}

export function confidenceLabel(level: ConfidenceLevel) {
  switch (level) {
    case 'high':
      return 'High confidence';
    case 'medium':
      return 'Supported by mail';
    case 'needs_review':
      return 'Needs review';
    case 'unable':
      return 'Unable to verify';
  }
}

export function confidenceColor(level: ConfidenceLevel) {
  switch (level) {
    case 'high':
      return 'success' as const;
    case 'medium':
      return 'primary' as const;
    case 'needs_review':
      return 'warning' as const;
    case 'unable':
      return 'textTertiary' as const;
  }
}
