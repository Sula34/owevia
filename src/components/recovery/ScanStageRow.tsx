import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMotionProfile } from '@/lib/motion';

type ScanStageRowProps = {
  label: string;
  current: boolean;
  done: boolean;
  index: number;
};

export function ScanStageRow({ label, current, done, index }: ScanStageRowProps) {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();
  const row = (
    <View style={[styles.row, current && { backgroundColor: `${Brand.blue}12`, borderColor: `${Brand.blue}28` }]}>
      <View
        style={[
          styles.dot,
          {
            backgroundColor: done ? Brand.mint : current ? Brand.blue : theme.surfaceAlt,
            borderColor: done ? Brand.mint : current ? Brand.blue : theme.border,
          },
        ]}>
        <AppText variant="caption" style={{ color: done || current ? '#FFFFFF' : theme.textTertiary, fontWeight: '700' }}>
          {done ? '✓' : index + 1}
        </AppText>
      </View>
      <AppText variant={current || done ? 'bodyStrong' : 'body'} color={done ? 'success' : current ? 'text' : 'textTertiary'}>
        {label}
      </AppText>
    </View>
  );

  if (reducedMotion) return row;
  return <Animated.View entering={FadeInDown.delay(index * 80).duration(320)}>{row}</Animated.View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
