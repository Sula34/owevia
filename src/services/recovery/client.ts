import { invokeFunction } from '@/lib/functions';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { canScanNow, nextScanAt, resolvePlan, type PlanId } from '@/lib/plan';
import {
  EMPTY_RECOVERY_SNAPSHOT,
  statusChipLabel,
  type ActivityEvent,
  type DataSource,
  type Opportunity,
  type RecoverySnapshot,
  type RecoveryStatus,
  type ScanJob,
  type ScanJobStatus,
} from '@/types/recovery';

import { localDraftFromOpportunity } from './actions';
import { connectGmailAccount } from './ingestion/gmail';
import { connectOutlookAccount } from './ingestion/outlook';
import { connectYahooAccount } from './ingestion/yahoo';

type OpportunityRow = {
  id: string;
  kind: Opportunity['kind'];
  status: RecoveryStatus;
  title: string;
  explanation: string;
  why_it_matters: string;
  potential_amount: number | string | null;
  merchant_name: string;
  merchant_domain: string | null;
  evidence: Opportunity['evidence'] | null;
  draft_request: string | null;
  fingerprint: string;
  found_at: string;
};

type SourceRow = {
  id: string;
  provider: DataSource['provider'];
  account_email: string;
  status: DataSource['status'];
  last_synced_at: string | null;
  last_error: string | null;
};

type EventRow = {
  id: string;
  title: string;
  created_at: string;
  opportunity_id: string | null;
};

type JobRow = {
  id: string;
  status: ScanJobStatus;
  stage: string | null;
  error: string | null;
  messages_examined: number;
  opportunities_created: number;
  started_at: string;
  completed_at: string | null;
};

function mapOpportunity(row: OpportunityRow): Opportunity {
  const evidence = row.evidence ?? {
    purchaseDate: null,
    merchantName: row.merchant_name,
    orderReference: null,
    purchaseAmount: null,
    currentAmount: null,
    productName: null,
    source: 'Authorized Gmail',
    sourceMessageIds: [],
  };
  return {
    id: row.id,
    merchant: {
      id: row.merchant_name.toLowerCase().replace(/\s+/g, '-'),
      name: row.merchant_name,
      domain: row.merchant_domain,
    },
    kind: row.kind,
    title: row.title,
    statusLabel: statusChipLabel(row.status),
    explanation: row.explanation,
    whyItMatters: row.why_it_matters,
    potentialAmount: row.potential_amount == null ? null : Number(row.potential_amount),
    status: row.status,
    foundAt: row.found_at,
    evidence,
    draftRequest: row.draft_request,
    fingerprint: row.fingerprint,
  };
}

function mapSource(row: SourceRow): DataSource {
  return {
    id: row.id,
    provider: row.provider,
    accountEmail: row.account_email,
    status: row.status,
    lastSyncedAt: row.last_synced_at,
    lastError: row.last_error,
  };
}

function mapEvent(row: EventRow): ActivityEvent {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    opportunityId: row.opportunity_id ?? undefined,
  };
}

function mapJob(row: JobRow): ScanJob {
  return {
    id: row.id,
    status: row.status,
    stage: row.stage,
    error: row.error,
    messagesExamined: row.messages_examined,
    opportunitiesCreated: row.opportunities_created,
    startedAt: row.started_at,
    completedAt: row.completed_at,
  };
}

function isMissingRelation(error: { message?: string; code?: string } | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  return error.code === 'PGRST205' || error.code === '42P01' || message.includes('does not exist') || message.includes('schema cache');
}

export async function loadRecoverySnapshot(): Promise<RecoverySnapshot> {
  if (!isSupabaseConfigured()) {
    return {
      ...EMPTY_RECOVERY_SNAPSHOT,
      loading: false,
      error: 'Supabase is not configured.',
    };
  }

  const client = getSupabase();
  const [sources, opportunities, events, jobs, completed, planRow] = await Promise.all([
    client.from('data_sources').select('*').order('created_at', { ascending: false }),
    client.from('opportunities').select('*').order('found_at', { ascending: false }),
    client.from('activity_events').select('*').order('created_at', { ascending: false }).limit(50),
    client.from('scan_jobs').select('*').order('started_at', { ascending: false }).limit(1),
    client.from('scan_jobs').select('completed_at').eq('status', 'complete').order('completed_at', { ascending: false }).limit(1),
    client.from('user_plans').select('plan, plus_expires_at').maybeSingle(),
  ]);

  const firstError = sources.error || opportunities.error || events.error || jobs.error;
  if (firstError) {
    const missing = isMissingRelation(firstError);
    return {
      ...EMPTY_RECOVERY_SNAPSHOT,
      loading: false,
      error: missing
        ? 'OWEVIA’s recovery tables are not in your Supabase project yet. Open the SQL editor, paste the recovery migration, run it, then try again.'
        : firstError.message,
    };
  }

  const latest = jobs.data?.[0] as JobRow | undefined;
  const inFlight = latest && latest.status !== 'complete' && latest.status !== 'failed';
  const mappedSources = ((sources.data ?? []) as SourceRow[]).map(mapSource);
  const lastCompletedScanAt = (completed.data?.[0] as { completed_at?: string } | undefined)?.completed_at ?? null;
  const plan: PlanId = planRow.error ? 'free' : resolvePlan(planRow.data?.plan, planRow.data?.plus_expires_at);
  const plusExpiresAt = planRow.data?.plus_expires_at ?? null;
  const unsyncedMailbox = mappedSources.some((item) => item.status !== 'disconnected' && !item.lastSyncedAt);
  const upcomingScan = unsyncedMailbox ? null : nextScanAt(lastCompletedScanAt, plan);
  const mappedOpportunities = ((opportunities.data ?? []) as OpportunityRow[]).map(mapOpportunity);
  const credits = mappedOpportunities
    .filter((item) => item.kind === 'unused_credit' && item.potentialAmount != null)
    .map((item) => ({
      id: item.id,
      merchantName: item.merchant.name,
      amount: item.potentialAmount as number,
      expiresAt: item.foundAt,
      source: item.evidence.source,
      opportunityId: item.id,
    }));

  return {
    loading: false,
    error: null,
    sources: mappedSources,
    opportunities: mappedOpportunities,
    events: ((events.data ?? []) as EventRow[]).map(mapEvent),
    credits,
    activeJob: inFlight && latest ? mapJob(latest) : null,
    plan,
    plusExpiresAt,
    lastCompletedScanAt,
    nextScanAt: upcomingScan,
    scanAvailable: unsyncedMailbox || canScanNow(lastCompletedScanAt, plan),
  };
}

export async function connectGmail() {
  return connectGmailAccount();
}

export async function connectOutlook() {
  return connectOutlookAccount();
}

export async function disconnectGmail() {
  return invokeFunction<{ disconnected: boolean }>('gmail-disconnect', { provider: 'gmail' });
}

export async function disconnectOutlook() {
  return invokeFunction<{ disconnected: boolean }>('gmail-disconnect', { provider: 'outlook' });
}

export async function connectYahoo() {
  return connectYahooAccount();
}

export async function disconnectYahoo() {
  return invokeFunction<{ disconnected: boolean }>('gmail-disconnect', { provider: 'yahoo' });
}

export async function deleteAccount() {
  return invokeFunction<{ deleted: boolean }>('delete-account', { confirm: 'DELETE' });
}

export async function askOwevia(question: string) {
  return invokeFunction<{ answer: string; source: 'ai' | 'records' }>('ask-owevia', { question });
}

export async function clearAssistantChat() {
  return invokeFunction<{ cleared: boolean }>('ask-owevia', { action: 'clear' });
}

export async function purgeImportedData() {
  return invokeFunction<{ purged: boolean }>('purge-data', { confirm: 'PURGE' });
}

export async function loadAssistantMessages() {
  const { data, error } = await getSupabase()
    .from('assistant_messages')
    .select('id, role, content, created_at')
    .order('created_at', { ascending: true })
    .limit(50);
  if (error) {
    if (isMissingRelation(error)) return [];
    throw new Error(error.message);
  }
  return (data ?? []) as { id: string; role: 'user' | 'assistant'; content: string; created_at: string }[];
}

export async function startGmailScan(dataSourceId?: string) {
  return invokeFunction<{ jobId: string; messagesExamined: number; opportunitiesCreated: number }>('gmail-sync', {
    dataSourceId,
  });
}

export async function loadScanJob(id: string) {
  const { data, error } = await getSupabase().from('scan_jobs').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapJob(data as JobRow) : null;
}

export async function markOpportunityStatus(id: string, status: RecoveryStatus) {
  const { error } = await getSupabase()
    .from('opportunities')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function prepareOpportunityRequest(item: Opportunity) {
  try {
    return await invokeFunction<{ draft: string; source: 'template' | 'ai' }>('prepare-request', {
      opportunityId: item.id,
    });
  } catch {
    const draft = item.draftRequest || localDraftFromOpportunity(item);
    await getSupabase()
      .from('opportunities')
      .update({
        draft_request: draft,
        status: item.status === 'found' || item.status === 'reviewed' ? 'action_ready' : item.status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', item.id);
    return { draft, source: 'template' as const };
  }
}
