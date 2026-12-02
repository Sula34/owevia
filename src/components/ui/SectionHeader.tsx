import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
};

export function SectionHeader({ title, subtitle }: SectionHeaderProps) {
  return (
    <View style={styles.wrap}>
      <AppText variant="subtitle">{title}</AppText>
      {subtitle ? (
        <AppText variant="caption" color="textSecondary">
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

export function TrustStrip() {
  const theme = useTheme();
  return (
    <View style={[styles.strip, { backgroundColor: `${Brand.blue}12`, borderColor: `${Brand.blue}22` }]}>
      <AppText variant="caption" style={{ color: theme.textSecondary }}>
        Answers use your stored OWEVIA records. Full AI replies need OpenAI billing on the server — not required for Gmail scans or recovery tracking.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 4,
    marginTop: Spacing.xxl,
    marginBottom: Spacing.md,
  },
  strip: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
