export function formatCurrency(amount: number, compact = false) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: compact && Math.abs(amount) >= 100 ? 0 : 2,
  }).format(amount);
}

export function formatSignedCurrency(amount: number) {
  return `+${formatCurrency(amount)}`;
}

export function formatMoneyOrUnknown(amount: number | null | undefined) {
  if (amount == null || Number.isNaN(amount)) return 'Unable to determine';
  return formatCurrency(amount);
}

export function formatLongDate(iso: string | null | undefined) {
  if (!iso) return 'Unable to determine';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unable to determine';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeDate(iso: string) {
  const date = new Date(iso);
  const now = Date.now();
  const delta = date.getTime() - now;
  const days = Math.round(delta / 86_400_000);

  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 1 && days < 14) return `In ${days} days`;
  if (days < -1 && days > -14) return `${Math.abs(days)} days ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
