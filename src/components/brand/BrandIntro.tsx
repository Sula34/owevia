import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/brand/LogoMark';
import { AppText } from '@/components/ui/AppText';
import { Brand } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';
import { useMotionProfile } from '@/lib/motion';

const INTRO_MS = 2800;

type BrandIntroProps = {
  onFinished: () => void;
  onReady?: () => void;
};

export function BrandIntro({ onFinished, onReady }: BrandIntroProps) {
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();
  const size = Math.min(layout.heroLogo, 220);
  const [canSkip, setCanSkip] = useState(false);

  const finishRef = useRef(onFinished);
  finishRef.current = onFinished;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  const dollarOpacity = useSharedValue(0);
  const dollarY = useSharedValue(58);
  const dollarScale = useSharedValue(0.7);
  const dollarRotate = useSharedValue(-12);
  const ringOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.18);
  const ribbonRotate = useSharedValue(-118);
  const ribbonOpacity = useSharedValue(0);
  const arrowProgress = useSharedValue(0);
  const formedOpacity = useSharedValue(0);
  const formedScale = useSharedValue(0.9);
  const glow = useSharedValue(0);
  const wordOpacity = useSharedValue(0);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = () => finishRef.current();
    readyRef.current?.();

    if (reducedMotion) {
      dollarOpacity.value = 0;
      formedOpacity.value = 1;
      formedScale.value = 1;
      wordOpacity.value = 1;
      glow.value = 0.28;
      timers.push(setTimeout(finish, 1600));
      return () => timers.forEach(clearTimeout);
    }

    dollarOpacity.value = withSequence(
      withTiming(1, { duration: 220 }),
      withDelay(1680, withTiming(0, { duration: 220 })),
    );
    dollarY.value = withDelay(120, withSpring(0, { damping: 10, stiffness: 150, mass: 0.65 }));
    dollarScale.value = withDelay(
      120,
      withSequence(withSpring(1.12, { damping: 9, stiffness: 160 }), withSpring(1, { damping: 12, stiffness: 150 })),
    );
    dollarRotate.value = withDelay(
      140,
      withSequence(
        withSpring(10, { damping: 11, stiffness: 170 }),
        withSpring(0, { damping: 13, stiffness: 150 }),
      ),
    );

    ringOpacity.value = withSequence(
      withDelay(620, withTiming(1, { duration: 220 })),
      withDelay(1000, withTiming(0, { duration: 220 })),
    );
    ringScale.value = withDelay(620, withSpring(1, { damping: 11, stiffness: 130 }));

    ribbonOpacity.value = withSequence(
      withDelay(980, withTiming(1, { duration: 240 })),
      withDelay(640, withTiming(0, { duration: 220 })),
    );
    ribbonRotate.value = withDelay(980, withTiming(0, { duration: 560, easing: Easing.out(Easing.cubic) }));

    arrowProgress.value = withDelay(1380, withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }));

    formedOpacity.value = withDelay(1760, withTiming(1, { duration: 320 }));
    formedScale.value = withDelay(1760, withSpring(1, { damping: 12, stiffness: 140 }));
    glow.value = withDelay(
      1880,
      withRepeat(
        withSequence(withTiming(0.5, { duration: 700 }), withTiming(0.22, { duration: 700 })),
        2,
        true,
      ),
    );
    wordOpacity.value = withDelay(2100, withTiming(1, { duration: 300 }));

    timers.push(setTimeout(() => setCanSkip(true), 1100));
    timers.push(setTimeout(() => void haptic('light'), 160));
    timers.push(setTimeout(() => void haptic('success'), 1780));
    timers.push(setTimeout(finish, INTRO_MS));

    return () => timers.forEach(clearTimeout);
  }, [
    arrowProgress,
    dollarOpacity,
    dollarRotate,
    dollarScale,
    dollarY,
    formedOpacity,
    formedScale,
    glow,
    reducedMotion,
    ribbonOpacity,
    ribbonRotate,
    ringOpacity,
    ringScale,
    wordOpacity,
  ]);

  const dollarStyle = useAnimatedStyle(() => ({
    opacity: dollarOpacity.value,
    transform: [
      { translateY: dollarY.value },
      { scale: dollarScale.value },
      { rotate: `${dollarRotate.value}deg` },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const ribbonStyle = useAnimatedStyle(() => ({
    opacity: ribbonOpacity.value,
    transform: [{ rotate: `${ribbonRotate.value}deg` }],
  }));

  const arrowStyle = useAnimatedStyle(() => {
    const p = arrowProgress.value;
    return {
      opacity: interpolate(p, [0, 0.2, 1], [0, 1, 1]) * interpolate(formedOpacity.value, [0, 1], [1, 0]),
      transform: [
        { translateX: interpolate(p, [0, 1], [-size * 0.14, size * 0.08]) },
        { translateY: interpolate(p, [0, 1], [size * 0.18, 0]) },
        { rotate: `${interpolate(p, [0, 1], [-24, 30])}deg` },
        { scale: interpolate(p, [0, 1], [0.4, 1]) },
      ],
    };
  });

  const formedStyle = useAnimatedStyle(() => ({
    opacity: formedOpacity.value,
    transform: [{ scale: formedScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: interpolate(glow.value, [0, 0.5], [0.9, 1.08]) }],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value,
    transform: [{ translateY: interpolate(wordOpacity.value, [0, 1], [10, 0]) }],
  }));

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]} accessibilityLabel="OWEVIA brand introduction">
      <View style={styles.stage}>
        <View style={{ width: size, height: size, overflow: 'visible' }}>
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                width: size * 0.78,
                height: size * 0.78,
                borderRadius: size,
                left: size * 0.11,
                top: size * 0.11,
                backgroundColor: 'rgba(46, 200, 255, 0.22)',
              },
              glowStyle,
            ]}
          />

          <Animated.View style={[StyleSheet.absoluteFill, styles.center, ringStyle]} pointerEvents="none">
            <Svg width={size} height={size} viewBox="0 0 200 200">
              <Defs>
                <SvgGradient id="ringGrad" x1="0" y1="1" x2="1" y2="0">
                  <Stop offset="0" stopColor={Brand.blue} />
                  <Stop offset="1" stopColor={Brand.cyan} />
                </SvgGradient>
              </Defs>
              <Circle
                cx="100"
                cy="102"
                r="58"
                stroke="url(#ringGrad)"
                strokeWidth="18"
                fill="none"
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, styles.center, ribbonStyle]} pointerEvents="none">
            <Svg width={size} height={size} viewBox="0 0 200 200">
              <Defs>
                <SvgGradient id="ribbonGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={Brand.purple} />
                  <Stop offset="1" stopColor={Brand.blueDeep} />
                </SvgGradient>
              </Defs>
              <Path
                d="M42 118 C48 64 92 38 138 52"
                stroke="url(#ribbonGrad)"
                strokeWidth="14"
                fill="none"
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, styles.center, dollarStyle]} pointerEvents="none">
            <Text style={[styles.dollar, { fontSize: size * 0.38, lineHeight: size * 0.44 }]}>$</Text>
          </Animated.View>

          <Animated.View pointerEvents="none" style={[styles.arrow, arrowStyle]}>
            <Svg width={size * 0.42} height={size * 0.42} viewBox="0 0 80 80">
              <Defs>
                <SvgGradient id="arrowGrad" x1="0" y1="1" x2="1" y2="0">
                  <Stop offset="0" stopColor={Brand.cyan} />
                  <Stop offset="1" stopColor={Brand.mint} />
                </SvgGradient>
              </Defs>
              <Path d="M12 54 L48 18 L62 18 L62 32 L26 68 Z" fill="url(#arrowGrad)" />
            </Svg>
          </Animated.View>

          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, formedStyle]}>
            <LogoMark size={size} recyclingKey="owevia-intro-formed" />
          </Animated.View>
        </View>

        <Animated.View style={[styles.wordmark, wordStyle]}>
          <AppText variant="title" style={[styles.word, { color: theme.text }]}>
            OWEVIA
          </AppText>
          <AppText variant="body" style={[styles.tagline, { color: theme.textSecondary }]}>
            Find it. Claim it. Get it back.
          </AppText>
        </Animated.View>
      </View>

      {canSkip ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip introduction"
          onPress={() => finishRef.current()}
          hitSlop={12}
          style={[styles.skip, { bottom: Math.max(insets.bottom, 18) }]}>
          <AppText variant="caption" style={{ color: theme.textTertiary }}>
            Skip
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    alignItems: 'center',
    gap: 20,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dollar: {
    color: Brand.dollar,
    fontWeight: '800',
    textAlign: 'center',
  },
  arrow: {
    position: 'absolute',
    right: 2,
    bottom: 8,
  },
  wordmark: {
    alignItems: 'center',
    gap: 6,
    minHeight: 56,
  },
  word: {
    letterSpacing: 5,
  },
  tagline: {
    textAlign: 'center',
  },
  skip: {
    position: 'absolute',
    alignSelf: 'center',
    padding: 12,
  },
});
