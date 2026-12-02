import { useEffect } from 'react';
import { StyleSheet, Text, View, type DimensionValue } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Brand } from '@/constants/theme';
import { useMotionProfile } from '@/lib/motion';

const DOTS: { left: DimensionValue; top: DimensionValue; delay: number; size: number }[] = [
  { left: '12%', top: '18%', delay: 0, size: 18 },
  { left: '78%', top: '22%', delay: 180, size: 14 },
  { left: '18%', top: '72%', delay: 320, size: 16 },
  { left: '70%', top: '68%', delay: 90, size: 13 },
  { left: '86%', top: '48%', delay: 240, size: 15 },
  { left: '8%', top: '46%', delay: 400, size: 12 },
];

export function FloatingDollars({ active }: { active: boolean }) {
  const { reducedMotion } = useMotionProfile();

  if (!active || reducedMotion) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {DOTS.map((dot, index) => (
        <FloatDot key={index} {...dot} />
      ))}
    </View>
  );
}

function FloatDot({ left, top, delay, size }: (typeof DOTS)[number]) {
  const y = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(0.55, { duration: 500 }));
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-18, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
          withTiming(10, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      ),
    );
  }, [delay, opacity, y]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: y.value }],
  }));

  return (
    <View style={[styles.slot, { left, top }]}>
      <Animated.View style={style}>
        <Text style={[styles.mark, { fontSize: size }]}>$</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    position: 'absolute',
  },
  mark: {
    color: Brand.blue,
    fontWeight: '700',
  },
});
