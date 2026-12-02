import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = {
  children: ReactNode;
  edges?: Edge[];
  scroll?: boolean;
  keyboard?: boolean;
  padded?: boolean;
  transparent?: boolean;
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
  style?: ViewStyle;
};

export function Screen({
  children,
  edges = ['top', 'left', 'right'],
  scroll = false,
  keyboard = false,
  padded = true,
  transparent = false,
  contentContainerStyle,
  style,
}: ScreenProps) {
  const theme = useTheme();
  const layout = useLayout();
  const pad = padded ? layout.horizontalPadding : 0;
  const backgroundColor = transparent ? 'transparent' : theme.background;

  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingHorizontal: pad, maxWidth: layout.maxWidth, width: '100%', alignSelf: 'center' },
        contentContainerStyle,
      ]}
      style={styles.flex}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, { paddingHorizontal: pad, maxWidth: layout.maxWidth, width: '100%', alignSelf: 'center' }, style]}>
      {children}
    </View>
  );

  const safe = (
    <SafeAreaView style={[styles.flex, { backgroundColor }]} edges={edges}>
      {body}
    </SafeAreaView>
  );

  if (!keyboard) return safe;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {safe}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
