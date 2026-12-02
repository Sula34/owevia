import { useEffect } from 'react';
import { Redirect, Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { RecoveryProvider } from '@/context/recovery';
import { useSession } from '@/context/session';
import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const { ready, user } = useSession();
  const theme = useTheme();

  useEffect(() => {
    try {
      const sub = Notifications.addNotificationResponseReceivedListener((response) => {
        const url = response.notification.request.content.data?.url;
        if (typeof url === 'string') {
          router.push(url as never);
        }
      });
      return () => sub.remove();
    } catch {
      return undefined;
    }
  }, []);

  if (ready && !user) {
    return <Redirect href="/auth" />;
  }

  return (
    <RecoveryProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          animation: Platform.OS === 'ios' ? 'default' : 'slide_from_right',
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="recovery/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="request/[id]"
          options={{
            headerShown: true,
            title: 'Request',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="connect/mail"
          options={{
            headerShown: true,
            title: 'Connect mailbox',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="connect/gmail"
          options={{
            headerShown: true,
            title: 'Connect Gmail',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="connect/outlook"
          options={{
            headerShown: true,
            title: 'Connect Outlook',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="connect/yahoo"
          options={{
            headerShown: true,
            title: 'Connect Yahoo Mail',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="scan"
          options={{
            headerShown: true,
            title: 'Find My Money',
            presentation: 'modal',
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/notifications"
          options={{
            headerShown: true,
            title: 'Notifications',
            presentation: Platform.OS === 'ios' ? 'formSheet' : 'modal',
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.surface },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="ask"
          options={{
            headerShown: true,
            title: 'Ask OWEVIA',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/index"
          options={{
            headerShown: true,
            title: 'Settings',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/privacy"
          options={{
            headerShown: true,
            title: 'Privacy & security',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/privacy-policy"
          options={{
            headerShown: true,
            title: 'Privacy Policy',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/terms"
          options={{
            headerShown: true,
            title: 'Terms of Service',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/legal"
          options={{
            headerShown: true,
            title: 'Legal & Support',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/faq"
          options={{
            headerShown: true,
            title: 'FAQ & Help',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/support"
          options={{
            headerShown: true,
            title: 'FAQ & Help',
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/delete-data"
          options={{
            headerShown: true,
            title: 'Delete My Data',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/delete-account"
          options={{
            headerShown: true,
            title: 'Delete My Account',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings/plan"
          options={{
            headerShown: true,
            title: 'Plan',
            headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.background },
            headerShadowVisible: false,
          }}
        />
      </Stack>
    </RecoveryProvider>
  );
}
