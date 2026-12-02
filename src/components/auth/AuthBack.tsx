import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

type AuthBackProps = {
  title: string;
};

export function AuthBack({ title }: AuthBackProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={12}
        onPress={() => {
          void haptic('selection');
          if (router.canGoBack()) router.back();
          else router.replace('/auth');
        }}
        style={[styles.back, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <AppText variant="title" style={{ color: theme.text, lineHeight: 28 }}>
          ‹
        </AppText>
      </Pressable>
      <AppText variant="subtitle">{title}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
