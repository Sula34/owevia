import { StyleProp, StyleSheet, View } from 'react-native';
import { Image, ImageStyle } from 'expo-image';

// Rendered asset: assets/images/logo-mark-padded.png
// Master source required: assets/images/logo-master-source.png (see scripts/generate-logo-assets.py)
const LOGO = require('@/assets/images/logo-mark-padded.png');

type LogoMarkProps = {
  size: number;
  style?: StyleProp<ImageStyle>;
  recyclingKey?: string;
  accessibilityLabel?: string;
};

export function LogoMark({
  size,
  style,
  recyclingKey = 'owevia-logo-v5-master-441c',
  accessibilityLabel = 'OWEVIA',
}: LogoMarkProps) {
  return (
    <View style={[styles.frame, { width: size, height: size }]}>
      <Image
        source={LOGO}
        style={[{ width: size, height: size }, style]}
        contentFit="contain"
        cachePolicy="none"
        recyclingKey={recyclingKey}
        accessibilityLabel={accessibilityLabel}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
