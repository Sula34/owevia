import { useMemo } from 'react';
import { PixelRatio, useWindowDimensions } from 'react-native';

export function useLayout() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const shortest = Math.min(width, height);
    const isCompact = shortest < 380;
    const isTablet = shortest >= 600;
    const maxWidth = isTablet ? 720 : width;
    const horizontalPadding = isTablet ? 32 : isCompact ? 16 : 20;
    const heroLogo = Math.min(width * 0.52, isTablet ? 260 : 228);
    const tabBarInset = 92;

    return {
      width,
      height,
      shortest,
      isCompact,
      isTablet,
      maxWidth,
      horizontalPadding,
      heroLogo,
      tabBarInset,
      pixelRatio: PixelRatio.get(),
      fontScale: PixelRatio.getFontScale(),
    };
  }, [height, width]);
}
