import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { CountUpAmount } from '@/components/recovery/CountUpAmount';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMotionProfile } from '@/lib/motion';

type HeroMoneyCardProps = {
  amount: number;
  opportunityCount: number;
  empty?: boolean;
  scanning?: boolean;
  findLabel?: string;
  findHint?: string;
  onFindMoney: () => void;
};

export function HeroMoneyCard({
  amount,
  opportunityCount,
  empty,
  scanning,
  findLabel,
  findHint,
  onFindMoney,
}: HeroMoneyCardProps) {
  const layout = useLayout();
  const countLabel =
    opportunityCount === 0
      ? 'No opportunities found yet'
      : `${opportunityCount} potential ${opportunityCount === 1 ? 'opportunity' : 'opportunities'}`;

  return (
    <LinearGradient
      colors={[Brand.blueDeep, Brand.blue, Brand.cyan]}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={[styles.hero, layout.isCompact && styles.heroCompact]}>
      <AppText variant="label" style={styles.heroMuted}>
        Potential money found
      </AppText>
      <View style={styles.amountWrap}>
        {empty ? null : <HeroAura />}
        {empty ? (
          <AppText variant="title" style={styles.heroEmpty}>
            Nothing found yet
          </AppText>
        ) : (
          <CountUpAmount value={amount} durationMs={1100} style={styles.heroAmount} />
        )}
      </View>
      <AppText variant="caption" style={styles.heroMuted}>
        {countLabel}
      </AppText>
      <Button
        label={scanning ? 'Scan in progress…' : findLabel ?? 'Find My Money'}
        onPress={onFindMoney}
        variant="inverse"
        disabled={scanning}
        style={styles.heroButton}
      />
      {findHint && !scanning ? (
        <AppText variant="caption" style={styles.heroMuted}>
          {findHint}
        </AppText>
      ) : null}
    </LinearGradient>
  );
}

function HeroAura() {
  const { reducedMotion } = useMotionProfile();
  if (reducedMotion) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <AuraRing delay={0} />
      <AuraRing delay={700} />
    </View>
  );
}

function AuraRing({ delay }: { delay: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }), -1, false),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.28 * (1 - progress.value),
    transform: [{ scale: 0.72 + progress.value * 0.55 }],
  }));

  return <Animated.View style={[styles.ring, style]} />;
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: Radii.xl,
    padding: Spacing.xxl,
    gap: Spacing.sm,
    overflow: 'hidden',
  },
  heroCompact: {
    padding: Spacing.lg,
  },
  heroMuted: {
    color: 'rgba(255,255,255,0.82)',
  },
  amountWrap: {
    minHeight: 48,
    justifyContent: 'center',
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 40,
    lineHeight: 46,
  },
  heroEmpty: {
    color: '#FFFFFF',
  },
  heroButton: {
    marginTop: Spacing.md,
  },
  ring: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
    alignSelf: 'center',
    top: -56,
    left: 12,
  },
});
