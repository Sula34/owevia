import { StyleSheet, View } from 'react-native';

import { LogoMark } from '@/components/brand/LogoMark';
import { Brand } from '@/constants/theme';

export function OweviaAvatar({ size = 28 }: { size?: number }) {
  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size / 2 }]}>
      <LogoMark size={size - 6} recyclingKey="owevia-avatar" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${Brand.blue}18`,
    borderWidth: 1,
    borderColor: `${Brand.cyan}33`,
  },
});
