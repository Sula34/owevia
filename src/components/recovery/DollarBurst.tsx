import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Brand } from '@/constants/theme';
import { useMotionProfile } from '@/lib/motion';

const PARTICLES = [
  { x: -18, y: -36, delay: 0, size: 14 },
  { x: 22, y: -28, delay: 40, size: 12 },
  { x: -32, y: -8, delay: 80, size: 11 },
  { x: 36, y: -6, delay: 60, size: 13 },
  { x: -10, y: 24, delay: 100, size: 12 },
  { x: 16, y: 28, delay: 50, size: 11 },
  { x: 4, y: -42, delay: 90, size: 10 },
  { x: -28, y: 16, delay: 70, size: 12 },
];

export function DollarBurst({ active }: { active: boolean }) {
  const { reducedMotion } = useMotionProfile();
  if (!active || reducedMotion) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap]}>
      {PARTICLES.map((particle, index) => (
        <BurstDot key={index} {...particle} />
      ))}
    </View>
  );
}

function BurstDot({ x, y, delay, size }: (typeof PARTICLES)[number]) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.15 ? progress.value / 0.15 : 1 - (progress.value - 0.15) / 0.85,
    transform: [
      { translateX: x * progress.value },
      { translateY: y * progress.value },
      { scale: 0.7 + progress.value * 0.4 },
    ],
  }));

  return (
    <Animated.View style={[styles.dot, style]}>
      <Text style={[styles.mark, { fontSize: size }]}>$</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
  },
  mark: {
    color: Brand.mint,
    fontWeight: '700',
  },
});
