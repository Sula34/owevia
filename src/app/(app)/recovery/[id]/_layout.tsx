import { Platform } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useRecovery } from '@/context/recovery';
import { useTheme } from '@/hooks/use-theme';

export default function RecoveryStackLayout() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOpportunity } = useRecovery();
  const opportunity = id ? getOpportunity(id) : undefined;
  const title = opportunity?.merchant.name ?? 'Opportunity';

  return (
    <Stack
      screenOptions={{
        headerTintColor: theme.text,
        headerStyle: { backgroundColor: theme.background },
        headerShadowVisible: false,
        headerBackTitle: Platform.OS === 'ios' ? 'Back' : undefined,
        contentStyle: { backgroundColor: theme.background },
        animation: Platform.OS === 'ios' ? 'default' : 'slide_from_right',
      }}>
      <Stack.Screen name="index" options={{ title }} />
      <Stack.Screen name="review" options={{ title: 'Review recovery' }} />
      <Stack.Screen name="track" options={{ title: 'Recovery status' }} />
      <Stack.Screen
        name="success"
        options={{ title: 'Recovered', headerBackVisible: false, gestureEnabled: false }}
      />
    </Stack>
  );
}
