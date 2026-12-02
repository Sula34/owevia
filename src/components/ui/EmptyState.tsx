import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { EmptyIllustration, type EmptyVisual } from '@/components/ui/EmptyIllustration';
import { Spacing } from '@/constants/theme';
import { useMotionProfile } from '@/lib/motion';

type EmptyStateProps = {
  title: string;
  body: string;
  visual?: EmptyVisual;
  action?: ReactNode;
  compact?: boolean;
};

export function EmptyState({ title, body, visual, action, compact = false }: EmptyStateProps) {
  const { reducedMotion } = useMotionProfile();
  const content = (
    <View style={[styles.wrap, compact && styles.compact]}>
      {visual ? (
        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no">
          <EmptyIllustration visual={visual} size={compact ? 96 : 120} />
        </View>
      ) : null}
      <AppText variant={compact ? 'subtitle' : 'title'} style={styles.title}>
        {title}
      </AppText>
      <AppText variant="body" color="textSecondary" style={styles.body}>
        {body}
      </AppText>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );

  if (reducedMotion) return content;
  return <Animated.View entering={FadeInDown.duration(380)}>{content}</Animated.View>;
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
  },
  compact: {
    paddingVertical: Spacing.lg,
  },
  art: {
    marginBottom: Spacing.sm,
  },
  title: {
    textAlign: 'center',
  },
  body: {
    textAlign: 'center',
    maxWidth: 320,
  },
  action: {
    marginTop: Spacing.md,
    alignSelf: 'stretch',
  },
});
