import { Redirect, Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useSession } from '@/context/session';
import { useTheme } from '@/hooks/use-theme';

export default function AuthLayout() {
  const theme = useTheme();
  const { ready, user } = useSession();

  if (ready && user) {
    return <Redirect href="/(app)/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'ios' ? 'slide_from_right' : 'slide_from_right',
        gestureEnabled: true,
        contentStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="register" />
      <Stack.Screen name="login" />
      <Stack.Screen name="forgot" />
    </Stack>
  );
}
