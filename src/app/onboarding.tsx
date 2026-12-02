import { useEffect, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { FloatingDollars } from '@/components/onboarding/FloatingDollars';
import { LogoMark } from '@/components/brand/LogoMark';
import { MoneyFoundDemo } from '@/components/onboarding/MoneyFoundDemo';
import { WorkflowSteps } from '@/components/onboarding/WorkflowSteps';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';
import { useLayout } from '@/hooks/use-layout';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';
import { track } from '@/lib/analytics';
import { useMotionProfile } from '@/lib/motion';

export default function OnboardingScreen() {
  const theme = useTheme();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { completeOnboarding, user } = useSession();
  const { reducedMotion } = useMotionProfile();
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const last = index === 2;

  const goLogin = async () => {
    await completeOnboarding();
    track('onboarding_completed');
    router.replace(user ? '/(app)/(tabs)' : '/auth');
  };

  const goNext = async () => {
    if (!last) {
      const next = index + 1;
      setIndex(next);
      scrollRef.current?.scrollTo({ x: next * width, animated: !reducedMotion });
      void haptic('selection');
      return;
    }
    await goLogin();
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1)));
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top + 8 }]}>
      <View style={[styles.top, { paddingHorizontal: layout.horizontalPadding }]}>
        <AppText variant="caption" color="textTertiary">
          {index + 1} of 3
        </AppText>
        <Pressable accessibilityRole="button" onPress={() => void goLogin()} hitSlop={8}>
          <AppText variant="caption" color="textSecondary">
            Skip
          </AppText>
        </Pressable>
      </View>

      <View style={styles.dots}>
        {[0, 1, 2].map((item) => (
          <Dot key={item} active={item === index} color={theme.primary} idle={theme.border} />
        ))}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        scrollEventThrottle={16}
        style={styles.pager}>
        <View style={[styles.slide, { width, paddingHorizontal: layout.horizontalPadding }]}>
          <View style={styles.heroStage}>
            <FloatingDollars active={index === 0} />
            <PulseLogo active={index === 0} reducedMotion={reducedMotion} />
          </View>
          <AppText variant="display" style={styles.centerText}>
            You may have money waiting for you.
          </AppText>
          <AppText variant="body" color="textSecondary" style={styles.centerText}>
            OWEVIA looks for legitimate opportunities to recover money you may be entitled to.
          </AppText>
        </View>

        <View style={[styles.slide, { width, paddingHorizontal: layout.horizontalPadding }]}>
          <MoneyFoundDemo active={index === 1} />
        </View>

        <View style={[styles.slide, { width, paddingHorizontal: layout.horizontalPadding }]}>
          <WorkflowSteps active={index === 2} />
          <AppText variant="title" style={styles.centerText}>
            Find it. Claim it. Get it back.
          </AppText>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: layout.horizontalPadding,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
          },
        ]}>
        <Button
          label={last ? 'Get Started' : 'Continue'}
          breathe={last}
          onPress={() => void goNext()}
        />
      </View>
    </View>
  );
}

function Dot({ active, color, idle }: { active: boolean; color: string; idle: string }) {
  const width = useSharedValue(active ? 22 : 8);
  useEffect(() => {
    width.value = withTiming(active ? 22 : 8, { duration: 220 });
  }, [active, width]);
  const style = useAnimatedStyle(() => ({ width: width.value, backgroundColor: active ? color : idle }));
  return <Animated.View style={[styles.dot, style]} />;
}

function PulseLogo({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!active || reducedMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withRepeat(
      withSequence(withTiming(1.04, { duration: 1200 }), withTiming(1, { duration: 1200 })),
      -1,
      true,
    );
  }, [active, reducedMotion, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[style, styles.logoWrap]}>
      <LogoMark size={160} recyclingKey="owevia-onboarding-v3" accessibilityLabel="OWEVIA" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.md,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingBottom: 12,
  },
  heroStage: {
    height: 200,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  logoWrap: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  logo: {
    width: 148,
    height: 148,
  },
  centerText: {
    textAlign: 'center',
  },
  footer: {
    gap: Spacing.sm,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
});
