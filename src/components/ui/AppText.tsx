import { type ReactNode } from 'react';
import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'display' | 'title' | 'subtitle' | 'body' | 'bodyStrong' | 'caption' | 'label' | 'amount';

type AppTextProps = TextProps & {
  variant?: Variant;
  color?: ThemeColor;
};

export function AppText({ variant = 'body', color = 'text', style, ...rest }: AppTextProps) {
  const theme = useTheme();
  const { isCompact } = useLayout();

  return (
    <Text
      style={[
        { color: theme[color], fontFamily: fontForVariant(variant) },
        variantStyles(isCompact)[variant],
        style,
      ]}
      {...rest}
    />
  );
}

function fontForVariant(variant: Variant) {
  if (variant === 'display' || variant === 'title' || variant === 'amount') return Fonts.display;
  if (variant === 'subtitle' || variant === 'bodyStrong' || variant === 'label') return Fonts.rounded;
  return Fonts.sans;
}

function variantStyles(isCompact: boolean) {
  return StyleSheet.create({
    display: {
      fontSize: isCompact ? 28 : 34,
      lineHeight: isCompact ? 34 : 40,
      fontWeight: '800',
      letterSpacing: -0.8,
    },
    title: {
      fontSize: isCompact ? 22 : 26,
      lineHeight: isCompact ? 28 : 32,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    subtitle: {
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '600',
    },
    body: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '400',
    },
    bodyStrong: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '600',
    },
    caption: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '400',
    },
    label: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    amount: {
      fontSize: isCompact ? 28 : 32,
      lineHeight: isCompact ? 34 : 38,
      fontWeight: Platform.select({ ios: '800', default: '800' }),
      letterSpacing: -1,
      fontVariant: ['tabular-nums'],
    },
  });
}
