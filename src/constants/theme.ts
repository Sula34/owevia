import { Platform, StyleSheet } from 'react-native';

import { FontFamily } from '@/constants/fonts';
import '@/global.css';

export const Brand = {
  blue: '#1E6BFF',
  blueDeep: '#0A3D8F',
  cyan: '#2EC8FF',
  mint: '#3EE0A0',
  purple: '#5B4FC9',
  navy: '#0B1B3A',
  dollar: '#0F2757',
} as const;

export const Colors = {
  light: {
    background: '#F3F6FB',
    surface: '#FFFFFF',
    surfaceAlt: '#E8EEF7',
    text: '#0B1B3A',
    textSecondary: '#5C6B82',
    textTertiary: '#8A97AB',
    border: '#E2E8F2',
    primary: Brand.blue,
    primaryText: '#FFFFFF',
    success: '#149A5B',
    warning: '#C47B12',
    danger: '#D64545',
    tabBar: '#FFFFFF',
    overlay: 'rgba(11, 27, 58, 0.45)',
    splash: '#FFFFFF',
  },
  dark: {
    background: '#070B14',
    surface: '#121A2A',
    surfaceAlt: '#1A2438',
    text: '#F3F6FB',
    textSecondary: '#9AA8BD',
    textTertiary: '#6E7C93',
    border: '#243049',
    primary: '#3B8CFF',
    primaryText: '#FFFFFF',
    success: '#3EE0A0',
    warning: '#F5B84C',
    danger: '#FF6B6B',
    tabBar: '#0C1220',
    overlay: 'rgba(0, 0, 0, 0.55)',
    splash: '#070B14',
  },
} as const;

export type ColorSchemeName = keyof typeof Colors;
export type ThemeColors = (typeof Colors)[ColorSchemeName];
export type ThemeColor = keyof ThemeColors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 999,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: FontFamily.regular,
    rounded: FontFamily.semibold,
    mono: 'ui-monospace',
    display: FontFamily.extrabold,
  },
  android: {
    sans: FontFamily.regular,
    rounded: FontFamily.semibold,
    mono: 'monospace',
    display: FontFamily.extrabold,
  },
  default: {
    sans: FontFamily.regular,
    rounded: FontFamily.semibold,
    mono: 'monospace',
    display: FontFamily.extrabold,
  },
  web: {
    sans: FontFamily.regular,
    rounded: FontFamily.semibold,
    mono: 'var(--font-mono)',
    display: FontFamily.extrabold,
  },
});

export function cardShadow(scheme: ColorSchemeName) {
  return Platform.select({
    ios: {
      shadowColor: scheme === 'dark' ? '#000000' : Brand.navy,
      shadowOpacity: scheme === 'dark' ? 0.35 : 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: {
      elevation: 3,
    },
    default: {},
  });
}

export const Hairline = StyleSheet.hairlineWidth;
