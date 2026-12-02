import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Glyph } from '@/components/ui/Glyph';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TrustBulletProps = {
  icon: 'shield' | 'mail' | 'check';
  title: string;
  body: string;
};

export function TrustBullet({ icon, title, body }: TrustBulletProps) {
  const theme = useTheme();
  const color = icon === 'check' ? Brand.mint : icon === 'shield' ? Brand.blue : Brand.cyan;
  const glyph = icon === 'mail' ? 'card-outline' : icon === 'shield' ? 'search-outline' : 'activity-outline';

  return (
    <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.icon, { backgroundColor: `${color}18` }]}>
        <Glyph name={glyph} size={18} color={color} />
      </View>
      <View style={styles.copy}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color="textSecondary">
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
});
