export type RecoveryStatus =
  | 'found'
  | 'reviewed'
  | 'action_ready'
  | 'submitted'
  | 'waiting'
  | 'recovered'
  | 'not_eligible'
  | 'dismissed';

export type OpportunityKind =
  | 'return_window'
  | 'refund_status'
  | 'subscription_price_change'
  | 'unused_credit'
  | 'warranty'
  | 'duplicate_charge';

export type DataSourceProvider = 'gmail' | 'outlook' | 'yahoo';

export type DataSourceStatus = 'disconnected' | 'connected' | 'syncing' | 'error';

export type ScanJobStatus =
  | 'queued'
  | 'connecting'
  | 'reading'
  | 'analyzing'
  | 'detecting'
  | 'complete'
  | 'failed';

export type Merchant = {
  id: string;
  name: string;
  domain: string | null;
};

export type Evidence = {
  purchaseDate: string | null;
  merchantName: string;
  orderReference: string | null;
  purchaseAmount: number | null;
  currentAmount: number | null;
  productName: string | null;
  source: string;
  sourceMessageIds: string[];
};

export type Opportunity = {
  id: string;
  merchant: Merchant;
  kind: OpportunityKind;
  title: string;
  statusLabel: string;
  explanation: string;
  whyItMatters: string;
  potentialAmount: number | null;
  status: RecoveryStatus;
  foundAt: string;
  evidence: Evidence;
  draftRequest: string | null;
  fingerprint: string;
};

export type ActivityEvent = {
  id: string;
  title: string;
  createdAt: string;
  opportunityId?: string;
};

export type CreditItem = {
  id: string;
  merchantName: string;
  amount: number;
  expiresAt: string;
  source: string;
  opportunityId?: string;
};

export type DataSource = {
  id: string;
  provider: DataSourceProvider;
  accountEmail: string;
  status: DataSourceStatus;
  lastSyncedAt: string | null;
  lastError: string | null;
};

export type ScanJob = {
  id: string;
  status: ScanJobStatus;
  stage: string | null;
  error: string | null;
  messagesExamined: number;
  opportunitiesCreated: number;
  startedAt: string;
  completedAt: string | null;
};

export type BillingPlan = 'free' | 'plus' | 'pro';

export type RecoverySnapshot = {
  loading: boolean;
  error: string | null;
  sources: DataSource[];
  opportunities: Opportunity[];
  events: ActivityEvent[];
  credits: CreditItem[];
  activeJob: ScanJob | null;
  plan: BillingPlan;
  plusExpiresAt: string | null;
  lastCompletedScanAt: string | null;
  nextScanAt: string | null;
  scanAvailable: boolean;
};

export const EMPTY_RECOVERY_SNAPSHOT: RecoverySnapshot = {
  loading: true,
  error: null,
  sources: [],
  opportunities: [],
  events: [],
  credits: [],
  activeJob: null,
  plan: 'free',
  plusExpiresAt: null,
  lastCompletedScanAt: null,
  nextScanAt: null,
  scanAvailable: true,
};

export const STATUS_ORDER: RecoveryStatus[] = [
  'found',
  'reviewed',
  'action_ready',
  'submitted',
  'waiting',
  'recovered',
];

export function statusTitle(status: RecoveryStatus) {
  switch (status) {
    case 'found':
      return 'Found';
    case 'reviewed':
      return 'Reviewed';
    case 'action_ready':
      return 'Action ready';
    case 'submitted':
      return 'Submitted';
    case 'waiting':
      return 'Waiting';
    case 'recovered':
      return 'Recovered';
    case 'not_eligible':
      return 'Not eligible';
    case 'dismissed':
      return 'Dismissed';
  }
}

export function statusChipLabel(status: RecoveryStatus) {
  switch (status) {
    case 'found':
      return 'Potential recovery';
    case 'reviewed':
      return 'Reviewed';
    case 'action_ready':
      return 'Request prepared';
    case 'submitted':
      return 'Submitted';
    case 'waiting':
      return 'Waiting';
    case 'recovered':
      return 'Recovered';
    case 'not_eligible':
      return 'Not eligible';
    case 'dismissed':
      return 'Dismissed';
  }
}

export function kindLabel(kind: OpportunityKind) {
  switch (kind) {
    case 'return_window':
      return 'Return window';
    case 'refund_status':
      return 'Refund status';
    case 'subscription_price_change':
      return 'Subscription price change';
    case 'unused_credit':
      return 'Unused credit';
    case 'warranty':
      return 'Warranty';
    case 'duplicate_charge':
      return 'Possible duplicate charge';
  }
}

export function greetingForHour(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function openPotential(opportunities: Opportunity[]) {
  return opportunities
    .filter((item) => item.status !== 'recovered' && item.status !== 'not_eligible' && item.status !== 'dismissed')
    .reduce((sum, item) => sum + (item.potentialAmount ?? 0), 0);
}

export function recoveredTotal(opportunities: Opportunity[]) {
  return opportunities
    .filter((item) => item.status === 'recovered')
    .reduce((sum, item) => sum + (item.potentialAmount ?? 0), 0);
}

export function openOpportunities(opportunities: Opportunity[]) {
  return opportunities.filter(
    (item) => item.status !== 'recovered' && item.status !== 'not_eligible' && item.status !== 'dismissed',
  );
}

export function isTerminalStatus(status: RecoveryStatus) {
  return status === 'recovered' || status === 'not_eligible' || status === 'dismissed';
}

export function gmailSource(sources: DataSource[]) {
  return sources.find((item) => item.provider === 'gmail' && item.status !== 'disconnected') ?? null;
}

export function outlookSource(sources: DataSource[]) {
  return sources.find((item) => item.provider === 'outlook' && item.status !== 'disconnected') ?? null;
}

export function yahooSource(sources: DataSource[]) {
  return sources.find((item) => item.provider === 'yahoo' && item.status !== 'disconnected') ?? null;
}

export function connectedMailbox(sources: DataSource[]) {
  return sources.find((item) => item.status !== 'disconnected') ?? null;
}
