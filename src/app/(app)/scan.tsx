import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { LogoPulse } from '@/components/recovery/LogoPulse';
import { ScanStageRow } from '@/components/recovery/ScanStageRow';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { formatLongDate } from '@/lib/format';
import { explainGmailError, gmailNeedsReconnect } from '@/lib/gmail-error';
import { haptic } from '@/lib/haptics';
import { PLAN_LIMITS } from '@/lib/plan';
import { dismissFirstRunGuide } from '@/lib/storage';
import { connectedMailbox } from '@/types/recovery';

const STAGE_ORDER = [
  'Connecting to mailbox...',
  'Reading relevant messages...',
  'Analyzing purchase information...',
  'Checking for opportunities...',
] as const;

export default function ScanScreen() {
  const { sources, activeJob, startScan, refresh, loading, scanAvailable, nextScanAt } = useRecovery();
  const gmail = connectedMailbox(sources);
  const started = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ messagesExamined: number; opportunitiesCreated: number } | null>(null);
  const [running, setRunning] = useState(false);
  const blocked = !loading && !scanAvailable && !activeJob && attempt === 0;

  useEffect(() => {
    if (loading) return;
    if (!gmail) {
      router.replace('/connect/mail');
    }
  }, [gmail, loading]);

  useEffect(() => {
    if (loading || !gmail || started.current || !scanAvailable) return;
    started.current = true;
    setRunning(true);
    void dismissFirstRunGuide();
    const interval = setInterval(() => {
      void refresh();
    }, 1200);
    void (async () => {
      try {
        const next = await startScan();
        setResult({
          messagesExamined: next.messagesExamined,
          opportunitiesCreated: next.opportunitiesCreated,
        });
        void haptic('success');
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Scan failed.');
      } finally {
        setRunning(false);
        clearInterval(interval);
        void refresh();
      }
    })();
    return () => clearInterval(interval);
  }, [attempt, gmail, loading, refresh, scanAvailable, startScan]);

  const stage = activeJob?.stage ?? (running ? 'Starting…' : null);
  const failed = Boolean(error || activeJob?.status === 'failed');
  const complete = Boolean(result) && !failed;
  const inProgress = !blocked && !failed && !complete;

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <LinearGradient colors={[`${Brand.blue}16`, `${Brand.cyan}08`]} style={styles.hero}>
        {inProgress ? <LogoPulse size={88} /> : null}
        <AppText variant="title" style={styles.center}>
          {blocked
            ? 'Scan not available yet'
            : failed
              ? 'Scan failed'
              : complete
                ? result?.opportunitiesCreated
                  ? 'Scan complete'
                  : 'Scan complete — no matches'
                : 'Looking through authorized mail'}
        </AppText>
        <AppText variant="body" color="textSecondary" style={styles.center}>
          {blocked
            ? `Free allows one Find My Money scan per mailbox every ${PLAN_LIMITS.free.scanCooldownDays} days. Next scan is ${nextScanAt ? formatLongDate(nextScanAt) : 'after the cooldown'}. A newly connected Outlook or Hotmail mailbox can still be scanned.`
            : 'Progress below comes from the backend, not a timer.'}
        </AppText>
      </LinearGradient>

      {blocked ? (
        <View style={styles.result}>
          <Button label="See OWEVIA Plus" onPress={() => router.replace('/settings/plan')} />
          <Button label="Close" variant="secondary" onPress={() => router.back()} />
        </View>
      ) : null}

      {blocked ? null : (
        <View style={styles.steps}>
          {STAGE_ORDER.map((label, index) => (
            <ScanStageRow
              key={label}
              label={label}
              index={index}
              current={stage === label}
              done={isStageDone(label, stage, complete)}
            />
          ))}
        </View>
      )}

      {failed ? (
        <EmptyState
          compact
          visual="scan"
          title="Something went wrong"
          body={explainGmailError(error || activeJob?.error || 'The scan did not finish. OWEVIA did not mark this as complete.')}
        />
      ) : null}

      {complete && result ? (
        <View style={[styles.resultCard, { backgroundColor: `${Brand.mint}12`, borderColor: `${Brand.mint}33` }]}>
          <AppText variant="subtitle" style={styles.center}>
            {result.opportunitiesCreated === 0
              ? 'No opportunities found yet.'
              : `${result.opportunitiesCreated} potential ${result.opportunitiesCreated === 1 ? 'opportunity' : 'opportunities'} found`}
          </AppText>
          <AppText variant="caption" color="textSecondary" style={styles.center}>
            Examined {result.messagesExamined} relevant message{result.messagesExamined === 1 ? '' : 's'} from your authorized mailbox.
          </AppText>
          <Button label="View Home" onPress={() => router.back()} />
        </View>
      ) : null}

      {failed ? (
        <View style={styles.result}>
          {gmailNeedsReconnect(error || activeJob?.error) ? (
            <Button label="Reconnect Gmail" onPress={() => router.replace('/connect/gmail')} />
          ) : (
            <Button
              label="Try Again"
              onPress={() => {
                started.current = false;
                setError(null);
                setResult(null);
                setRunning(false);
                setAttempt((value) => value + 1);
              }}
            />
          )}
          <Button label="Close" variant="secondary" onPress={() => router.back()} />
        </View>
      ) : null}
    </Screen>
  );
}

function isStageDone(label: string, stage: string | null, complete: boolean) {
  if (complete) return true;
  if (!stage) return false;
  const currentIndex = STAGE_ORDER.indexOf(stage as (typeof STAGE_ORDER)[number]);
  const labelIndex = STAGE_ORDER.indexOf(label as (typeof STAGE_ORDER)[number]);
  return currentIndex > labelIndex && labelIndex >= 0;
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.md,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
    borderRadius: Radii.xl,
  },
  center: {
    textAlign: 'center',
  },
  steps: {
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  result: {
    gap: Spacing.sm,
    paddingTop: Spacing.md,
  },
  resultCard: {
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radii.xl,
    borderWidth: 1,
  },
});
