import 'react-native-gesture-handler';
import 'react-native-reanimated';

import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppText } from '@/components/ui/AppText';
import { SessionProvider, useSession } from '@/context/session';
import { useAppFonts } from '@/hooks/use-fonts';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

try {
  SplashScreen.setOptions({ duration: 250, fade: true });
} catch {
  // Native splash may already be gone in fast refresh.
}

function NavigationChrome() {
  const session = useSession();
  const scheme = useResolvedScheme();
  const theme = useTheme();
  const { loaded: fontsLoaded } = useAppFonts();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.background);
    if (Platform.OS === 'android') {
      NavigationBar.setStyle(scheme === 'dark' ? 'dark' : 'light');
    }
  }, [scheme, theme.background]);

  useEffect(() => {
    if (session.ready && fontsLoaded) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, session.ready]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
        <AppText variant="title">OWEVIA</AppText>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: theme.background },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="intro" options={{ gestureEnabled: false }} />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="login" />
        <Stack.Screen name="auth" options={{ animation: 'fade' }} />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SessionProvider>
        <NavigationChrome />
      </SessionProvider>
    </GestureHandlerRootView>
  );
}
