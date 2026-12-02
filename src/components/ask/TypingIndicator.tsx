import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMotionProfile } from '@/lib/motion';

import { OweviaAvatar } from './OweviaAvatar';

export function TypingIndicator() {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();

  return (
    <View style={styles.row}>
      <OweviaAvatar size={28} />
      <View style={[styles.bubble, { backgroundColor: theme.surface }]}>
        {reducedMotion ? (
          <View style={styles.staticDot} />
        ) : (
          <>
            <Dot delay={0} />
            <Dot delay={120} />
            <Dot delay={240} />
          </>
        )}
      </View>
    </View>
  );
}

function Dot({ delay }: { delay: number }) {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.35, { duration: 320 })), -1, true),
    );
  }, [delay, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    alignSelf: 'flex-start',
  },
  bubble: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.lg,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.cyan,
  },
  staticDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.cyan,
    opacity: 0.7,
  },
});
