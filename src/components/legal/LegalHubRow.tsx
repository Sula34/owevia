import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { LegalIcon, type LegalIconName } from '@/components/legal/LegalIcon';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMotionProfile } from '@/lib/motion';
import { LinearGradient } from 'expo-linear-gradient';

type LegalHubRowProps = {
  icon: LegalIconName;
  title: string;
  subtitle: string;
  onPress?: () => void;
  index?: number;
  destructive?: boolean;
};

export function LegalHubRow({ icon, title, subtitle, onPress, index = 0, destructive = false }: LegalHubRowProps) {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();
  const iconColor = destructive ? theme.danger : theme.primary;

  const content = (
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: destructive ? `${theme.danger}14` : `${theme.primary}12` }]}>
        <LegalIcon name={icon} color={iconColor} size={20} />
      </View>
      <View style={styles.copy}>
        <AppText variant="bodyStrong" color={destructive ? 'danger' : undefined}>
          {title}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {subtitle}
        </AppText>
      </View>
      {onPress ? (
        <AppText variant="caption" color="textTertiary">
          ›
        </AppText>
      ) : null}
    </View>
  );

  const card = onPress ? <Card onPress={onPress}>{content}</Card> : <Card>{content}</Card>;

  if (reducedMotion) return card;

  return (
    <Animated.View entering={FadeInDown.delay(index * 55).duration(320)}>
      {card}
    </Animated.View>
  );
}

export function LegalHubHeader() {
  const { reducedMotion } = useMotionProfile();

  const gradient = (
    <LinearGradient
      colors={[`${Brand.blue}18`, `${Brand.cyan}10`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.headerGradient}>
      <AppText variant="caption" color="textSecondary">
        Policies, help, and account controls for OWEVIA.
      </AppText>
    </LinearGradient>
  );

  if (reducedMotion) return gradient;

  return <Animated.View entering={FadeInDown.duration(280)}>{gradient}</Animated.View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  headerGradient: {
    borderRadius: Radii.lg,
    padding: Spacing.lg,
  },
});
