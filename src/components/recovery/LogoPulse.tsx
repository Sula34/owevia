import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { LogoMark } from '@/components/brand/LogoMark';
import { Brand } from '@/constants/theme';
import { useMotionProfile } from '@/lib/motion';

export function LogoPulse({ size = 72 }: { size?: number }) {
  const { reducedMotion } = useMotionProfile();
  const pulse = useSharedValue(1);
  const glow = useSharedValue(0.35);

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 1;
      glow.value = 0.2;
      return;
    }
    pulse.value = withRepeat(
      withSequence(withTiming(1.04, { duration: 700 }), withTiming(1, { duration: 700 })),
      3,
      false,
    );
    glow.value = withRepeat(
      withSequence(withTiming(0.7, { duration: 700 }), withTiming(0.25, { duration: 700 })),
      3,
      false,
    );
  }, [glow, pulse, reducedMotion]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: pulse.value * 1.12 }],
  }));
  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
      <Animated.View
        style={[
          styles.glow,
          glowStyle,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: Brand.cyan },
        ]}
      />
      <Animated.View style={imageStyle}>
        <LogoMark size={size} recyclingKey="owevia-pulse" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
  },
});
