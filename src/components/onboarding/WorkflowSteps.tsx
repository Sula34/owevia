import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMotionProfile } from '@/lib/motion';

const STEPS = [
  { title: 'FIND', body: 'OWEVIA discovers potential opportunities.' },
  { title: 'REVIEW', body: 'You see why the opportunity was detected.' },
  { title: 'CLAIM', body: 'OWEVIA helps you take the next step.' },
  { title: 'RECOVER', body: 'Track the result.' },
];

export function WorkflowSteps({ active }: { active: boolean }) {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();

  if (!active) return <View style={styles.slot} />;

  return (
    <View style={styles.slot}>
      {STEPS.map((step, index) => (
        <Animated.View
          key={step.title}
          {...(!reducedMotion ? { entering: FadeInDown.delay(index * 90).duration(420) } : null)}
          style={styles.block}>
          <View style={[styles.badge, { backgroundColor: theme.surfaceAlt }]}>
            <AppText variant="label" style={{ color: Brand.blue }}>
              {step.title}
            </AppText>
          </View>
          <AppText variant="body" color="textSecondary" style={styles.body}>
            {step.body}
          </AppText>
          {index < STEPS.length - 1 ? (
            <AppText variant="title" style={[styles.arrow, { color: theme.textTertiary }]}>
              ↓
            </AppText>
          ) : null}
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    width: '100%',
    minHeight: 280,
  },
  block: {
    alignItems: 'center',
    gap: 4,
  },
  badge: {
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  body: {
    textAlign: 'center',
  },
  arrow: {
    fontSize: 18,
    lineHeight: 22,
    marginVertical: 2,
  },
});
