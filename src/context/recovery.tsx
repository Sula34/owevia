import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  connectGmail,
  connectOutlook,
  connectYahoo,
  disconnectGmail,
  disconnectOutlook,
  disconnectYahoo,
  loadRecoverySnapshot,
  markOpportunityStatus,
  prepareOpportunityRequest,
  startGmailScan,
} from '@/services/recovery';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { EMPTY_RECOVERY_SNAPSHOT, type Opportunity, type RecoverySnapshot, type RecoveryStatus } from '@/types/recovery';
import { useSession } from '@/context/session';

type RecoveryContextValue = RecoverySnapshot & {
  refreshing: boolean;
  getOpportunity: (id: string) => Opportunity | undefined;
  refresh: () => Promise<void>;
  connectGmailAccount: () => Promise<void>;
  connectOutlookAccount: () => Promise<void>;
  connectYahooAccount: () => Promise<void>;
  disconnectGmailAccount: () => Promise<void>;
  disconnectOutlookAccount: () => Promise<void>;
  disconnectYahooAccount: () => Promise<void>;
  startScan: () => Promise<{ jobId: string; messagesExamined: number; opportunitiesCreated: number }>;
  markReviewed: (id: string) => Promise<void>;
  prepareRequest: (id: string) => Promise<void>;
  markUserSent: (id: string) => Promise<void>;
  dismissOpportunity: (id: string) => Promise<void>;
  confirmRecovered: (id: string) => Promise<void>;
};

const empty: RecoverySnapshot = EMPTY_RECOVERY_SNAPSHOT;

const RecoveryContext = createContext<RecoveryContextValue | null>(null);

export function RecoveryProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const [snapshot, setSnapshot] = useState<RecoverySnapshot>(empty);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setSnapshot({ ...empty, loading: false });
      return;
    }
    setRefreshing(true);
    try {
      const next = await loadRecoverySnapshot();
      setSnapshot(next);
    } catch (error) {
      setSnapshot({
        ...empty,
        loading: false,
        error: error instanceof Error ? error.message : 'Unable to load recovery data.',
      });
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured()) return undefined;
    const client = getSupabase();
    const channel = client
      .channel(`recovery-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'opportunities' }, () => {
        void refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scan_jobs' }, () => {
        void refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'data_sources' }, () => {
        void refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_events' }, () => {
        void refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_plans' }, () => {
        void refresh();
      })
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [refresh, user]);

  const getOpportunity = useCallback(
    (id: string) => snapshot.opportunities.find((item) => item.id === id),
    [snapshot.opportunities],
  );

  const connectGmailAccount = useCallback(async () => {
    await connectGmail();
    await refresh();
  }, [refresh]);

  const disconnectGmailAccount = useCallback(async () => {
    await disconnectGmail();
    await refresh();
  }, [refresh]);

  const connectOutlookAccount = useCallback(async () => {
    await connectOutlook();
    await refresh();
  }, [refresh]);

  const disconnectOutlookAccount = useCallback(async () => {
    await disconnectOutlook();
    await refresh();
  }, [refresh]);

  const connectYahooAccount = useCallback(async () => {
    await connectYahoo();
    await refresh();
  }, [refresh]);

  const disconnectYahooAccount = useCallback(async () => {
    await disconnectYahoo();
    await refresh();
  }, [refresh]);

  const startScan = useCallback(async () => {
    const connected = snapshot.sources.filter((item) => item.status !== 'disconnected');
    const source =
      connected.find((item) => !item.lastSyncedAt) ??
      connected.find((item) => item.provider === 'outlook') ??
      connected[0];
    const result = await startGmailScan(source?.id);
    await refresh();
    return result;
  }, [refresh, snapshot.sources]);

  const updateStatus = useCallback(
    async (id: string, status: RecoveryStatus) => {
      await markOpportunityStatus(id, status);
      await refresh();
    },
    [refresh],
  );

  const markReviewed = useCallback(async (id: string) => {
    const item = getOpportunity(id);
    if (!item || item.status !== 'found') return;
    await updateStatus(id, 'reviewed');
  }, [getOpportunity, updateStatus]);

  const prepareRequest = useCallback(
    async (id: string) => {
      const item = getOpportunity(id);
      if (!item) return;
      await prepareOpportunityRequest(item);
      await refresh();
    },
    [getOpportunity, refresh],
  );

  const markUserSent = useCallback(async (id: string) => {
    await updateStatus(id, 'waiting');
  }, [updateStatus]);

  const dismissOpportunity = useCallback(async (id: string) => {
    await updateStatus(id, 'dismissed');
  }, [updateStatus]);

  const confirmRecovered = useCallback(async (id: string) => {
    await updateStatus(id, 'recovered');
  }, [updateStatus]);

  const value = useMemo(
    () => ({
      ...snapshot,
      refreshing,
      getOpportunity,
      refresh,
      connectGmailAccount,
      connectOutlookAccount,
      connectYahooAccount,
      disconnectGmailAccount,
      disconnectOutlookAccount,
      disconnectYahooAccount,
      startScan,
      markReviewed,
      prepareRequest,
      markUserSent,
      dismissOpportunity,
      confirmRecovered,
    }),
    [
      connectGmailAccount,
      connectOutlookAccount,
      connectYahooAccount,
      disconnectGmailAccount,
      disconnectOutlookAccount,
      disconnectYahooAccount,
      getOpportunity,
      confirmRecovered,
      dismissOpportunity,
      markReviewed,
      markUserSent,
      prepareRequest,
      refresh,
      refreshing,
      snapshot,
      startScan,
    ],
  );

  return <RecoveryContext.Provider value={value}>{children}</RecoveryContext.Provider>;
}

export function useRecovery() {
  const value = useContext(RecoveryContext);
  if (!value) {
    throw new Error('useRecovery must be used within RecoveryProvider');
  }
  return value;
}
