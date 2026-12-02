import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/theme';
import { useMotionProfile } from '@/lib/motion';

const LOOKS_FOR = [
  'Unused credits and gift cards',
  'Refunds and return windows',
  'Subscription price changes',
  'Warranty and duplicate-charge signals',
] as const;

export function MoneyFoundDemo({ active }: { active: boolean }) {
  const { reducedMotion } = useMotionProfile();
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (!active) {
      setVisibleCount(0);
      return;
    }

    if (reducedMotion) {
      setVisibleCount(LOOKS_FOR.length);
      return;
    }

    setVisibleCount(0);
    const timers = LOOKS_FOR.map((_, index) =>
      setTimeout(() => setVisibleCount(index + 1), 280 + index * 380),
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [active, reducedMotion]);

  return (
    <View style={styles.wrap}>
      <AppText variant="subtitle">What OWEVIA looks for</AppText>
      <AppText variant="caption" color="textSecondary" style={styles.note}>
        Illustrative categories only — not your account, and not a claim that money was found.
      </AppText>

      <View style={styles.list}>
        {LOOKS_FOR.map((label, index) =>
          index < visibleCount ? (
            <Animated.View
              key={label}
              {...(!reducedMotion ? { entering: FadeInDown.duration(320) } : null)}>
              <Card style={styles.row}>
                <AppText variant="body">{label}</AppText>
              </Card>
            </Animated.View>
          ) : (
            <View key={label} style={styles.placeholder} />
          ),
        )}
      </View>

      <AppText variant="caption" color="textTertiary" style={styles.footer}>
        Real results only appear after you connect Gmail and OWEVIA finds supporting evidence in your mail.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: Spacing.sm,
  },
  note: {
    marginBottom: Spacing.sm,
  },
  list: {
    gap: Spacing.sm,
    minHeight: 220,
  },
  row: {
    paddingVertical: Spacing.md,
  },
  placeholder: {
    height: 52,
  },
  footer: {
    marginTop: Spacing.sm,
    textAlign: 'center',
    lineHeight: 18,
  },
});
