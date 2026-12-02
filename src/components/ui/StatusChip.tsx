import { StyleSheet, View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { statusChipLabel, type RecoveryStatus } from '@/types/recovery';

import { AppText } from './AppText';

export function StatusChip({ status, label }: { status: RecoveryStatus; label?: string }) {
  const theme = useTheme();
  const palette = chipPalette(status, theme.primary, theme.success, theme.warning, theme.textTertiary, theme.surfaceAlt, theme.text);

  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      <AppText variant="caption" style={[styles.label, { color: palette.fg }]}>
        {label ?? statusChipLabel(status)}
      </AppText>
    </View>
  );
}

function chipPalette(
  status: RecoveryStatus,
  primary: string,
  success: string,
  warning: string,
  muted: string,
  surfaceAlt: string,
  text: string,
) {
  switch (status) {
    case 'found':
      return { bg: `${primary}18`, fg: primary };
    case 'reviewed':
      return { bg: surfaceAlt, fg: text };
    case 'action_ready':
      return { bg: `${primary}18`, fg: primary };
    case 'submitted':
    case 'waiting':
      return { bg: `${warning}22`, fg: warning };
    case 'recovered':
      return { bg: `${success}22`, fg: success };
    case 'not_eligible':
    case 'dismissed':
      return { bg: surfaceAlt, fg: muted };
  }
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  label: {
    fontWeight: '600',
  },
});
