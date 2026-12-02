import { StyleSheet, View } from 'react-native';

import { LogoMark } from '@/components/brand/LogoMark';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/hooks/use-theme';

type LogoLockupProps = {
  size?: number;
  showWordmark?: boolean;
};

export function LogoLockup({ size = 72, showWordmark = true }: LogoLockupProps) {
  const theme = useTheme();

  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="OWEVIA">
      <LogoMark size={size} />
      {showWordmark ? (
        <View>
          <AppText variant="title" style={{ color: theme.text, letterSpacing: 3 }}>
            OWEVIA
          </AppText>
          <AppText variant="caption" color="textSecondary">
            Find it. Claim it. Get it back.
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
