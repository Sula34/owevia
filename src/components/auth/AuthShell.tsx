import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMotionProfile } from '@/lib/motion';

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const translateY = useSharedValue(reducedMotion ? 0 : 10);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: reducedMotion ? 1 : 320 });
    translateY.value = withTiming(0, { duration: reducedMotion ? 1 : 320 });
  }, [opacity, reducedMotion, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const light = theme.splash === '#FFFFFF';

  return (
    <View style={{ flex: 1, backgroundColor: light ? '#FFFFFF' : theme.background }}>
      <LinearGradient
        colors={light ? ['#FFFFFF', '#EEF4FF', theme.background] : ['#121A2A', theme.background]}
        style={StyleSheet.absoluteFill}
      />
      <Screen
        scroll
        keyboard
        transparent
        edges={['top', 'left', 'right', 'bottom']}
        contentContainerStyle={styles.content}>
        <Animated.View style={[styles.body, animatedStyle]}>{children}</Animated.View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingBottom: 32,
    flexGrow: 1,
    justifyContent: 'center',
  },
  body: {
    gap: Spacing.xl,
  },
});
