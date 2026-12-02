import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Glyph, type GlyphName } from '@/components/ui/Glyph';
import { Brand, Radii, Spacing, cardShadow } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

const ICONS: Record<string, 'home' | 'search' | 'card' | 'activity' | 'person'> = {
  index: 'home',
  recoveries: 'search',
  credits: 'card',
  activity: 'activity',
  profile: 'person',
};

type TabBarProps = {
  state: {
    index: number;
    routes: Array<{ key: string; name: string; params?: object }>;
  };
  descriptors: Record<
    string,
    {
      options: {
        tabBarLabel?: unknown;
        title?: unknown;
        tabBarAccessibilityLabel?: string;
      };
    }
  >;
  navigation: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => {
      defaultPrevented: boolean;
    };
    navigate: (name: string, params?: object) => void;
  };
};

export function TabBar({ state, descriptors, navigation }: TabBarProps) {
  const theme = useTheme();
  const scheme = useResolvedScheme();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 8);
  const sidePad = layout.isCompact || Platform.OS === 'android' ? Spacing.sm : Spacing.lg;
  const labelSize = layout.isCompact || Platform.OS === 'android' ? 10 : 12;

  return (
    <View style={[styles.outer, { paddingBottom: bottomPad, paddingHorizontal: sidePad }]}>
      <View
        style={[
          styles.bar,
          cardShadow(scheme),
          {
            backgroundColor: theme.tabBar,
            borderColor: theme.border,
          },
        ]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key].options;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : typeof options.title === 'string'
                ? options.title
                : route.name;
          const icon = ICONS[route.name] ?? 'home';
          const color = focused ? theme.primary : theme.textTertiary;
          const glyph = (focused ? icon : `${icon}-outline`) as GlyphName;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? String(label)}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  void haptic('selection');
                  navigation.navigate(route.name, route.params);
                }
              }}
              style={styles.item}>
              <View style={[styles.iconWrap, focused && { backgroundColor: `${Brand.blue}14` }]}>
                <Glyph name={glyph} size={22} color={color} />
              </View>
              <AppText
                variant="caption"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
                allowFontScaling={false}
                ellipsizeMode="clip"
                style={[
                  styles.label,
                  {
                    color,
                    fontWeight: focused ? '700' : '500',
                    fontSize: labelSize,
                    lineHeight: labelSize + 3,
                  },
                ]}>
                {String(label)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.xl,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 48,
    paddingHorizontal: 2,
  },
  label: {
    width: '100%',
    textAlign: 'center',
  },
  iconWrap: {
    width: 36,
    height: 28,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
