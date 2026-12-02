import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Brand, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMotionProfile } from '@/lib/motion';
import type { RecoveryStatus } from '@/types/recovery';

type StepState = 'done' | 'current' | 'todo';

const STEPS: { id: string; label: string; match: RecoveryStatus[] }[] = [
  { id: 'found', label: 'Opportunity detected', match: ['found'] },
  { id: 'reviewed', label: 'Reviewed', match: ['reviewed'] },
  { id: 'prepared', label: 'Request prepared', match: ['action_ready', 'submitted'] },
  { id: 'waiting', label: 'Waiting for user action', match: ['waiting'] },
  { id: 'recovered', label: 'Recovery confirmed', match: ['recovered'] },
];

function stepState(status: RecoveryStatus, index: number): StepState {
  if (status === 'not_eligible') {
    if (index < STEPS.length - 1) {
      const reached = reachedIndex(status);
      if (index < reached) return 'done';
      if (index === reached) return 'current';
      return 'todo';
    }
    return 'current';
  }

  const reached = reachedIndex(status);
  if (index < reached) return 'done';
  if (index === reached) return status === 'recovered' ? 'done' : 'current';
  if (status === 'recovered' && index === STEPS.length - 1) return 'done';
  return 'todo';
}

function reachedIndex(status: RecoveryStatus) {
  if (status === 'found') return 0;
  if (status === 'reviewed') return 1;
  if (status === 'action_ready' || status === 'submitted') return 2;
  if (status === 'waiting') return 3;
  if (status === 'recovered') return 4;
  if (status === 'not_eligible') return 3;
  return 0;
}

export function RecoveryTimeline({ status }: { status: RecoveryStatus }) {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();

  return (
    <View style={styles.list} accessibilityRole="summary">
      {STEPS.map((step, index) => {
        const state = stepState(status, index);
        const isLast = index === STEPS.length - 1;
        const label = status === 'not_eligible' && isLast ? 'Not eligible' : step.label;
        const mark = state === 'done' ? '✓' : state === 'current' ? '●' : '○';
        const color =
          state === 'done' ? theme.success : state === 'current' ? Brand.blue : theme.textTertiary;

        const row = (
          <View style={styles.row}>
            <View style={styles.rail}>
              <AppText variant="bodyStrong" style={{ color }}>
                {mark}
              </AppText>
              {index < STEPS.length - 1 ? (
                <View style={[styles.line, { backgroundColor: state === 'done' ? theme.success : theme.border }]} />
              ) : null}
            </View>
            <AppText variant="body" style={[styles.label, { color: state === 'todo' ? theme.textTertiary : theme.text }]}>
              {label}
            </AppText>
          </View>
        );

        if (reducedMotion) {
          return <View key={step.id}>{row}</View>;
        }

        return (
          <Animated.View key={step.id} entering={FadeIn.delay(index * 120).duration(280)}>
            {row}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 36,
    gap: Spacing.md,
  },
  rail: {
    width: 22,
    alignItems: 'center',
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 16,
    marginVertical: 4,
    borderRadius: 1,
  },
  label: {
    flex: 1,
    paddingTop: 2,
  },
});
