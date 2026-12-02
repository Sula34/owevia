import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Radii, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';
import { useTheme } from '@/hooks/use-theme';
import {
  registerPushToken,
  sendLocalNotification,
  type NotificationKind,
} from '@/lib/notifications';
import type { LockScreenPrivacy } from '@/types/session';

const OPTIONS: { value: LockScreenPrivacy; title: string; body: string }[] = [
  {
    value: 'hidden',
    title: 'Hidden',
    body: 'Lock screen shows only that you have an OWEVIA update. No recovery language.',
  },
  {
    value: 'generic',
    title: 'Generic (recommended)',
    body: 'Mentions recoveries or credits, but never dollar amounts.',
  },
  {
    value: 'detailed',
    title: 'Detailed',
    body: 'May include amounts from your own verified opportunities, such as a potential recovery found in your account.',
  },
];

export default function NotificationSettingsScreen() {
  const theme = useTheme();
  const { lockScreenPrivacy, setPrivacy } = useSession();
  const [tokenState, setTokenState] = useState('Checking push registration…');
  const [pushDenied, setPushDenied] = useState(false);

  const refreshPushState = () => {
    registerPushToken(lockScreenPrivacy).then((result) => {
      if (result.token) {
        setPushDenied(false);
        setTokenState(`${Platform.OS === 'ios' ? 'APNs' : 'FCM'} ready — remote alerts enabled`);
        return;
      }
      if (result.reason === 'simulator') {
        setPushDenied(false);
        setTokenState('Push tokens require a physical device');
        return;
      }
      if (result.reason === 'denied') {
        setPushDenied(true);
        setTokenState('Notifications permission is off');
        return;
      }
      setPushDenied(false);
      setTokenState('Local previews work; remote push needs a TestFlight or production build');
    });
  };

  useEffect(() => {
    refreshPushState();
  }, [lockScreenPrivacy]);

  const preview = (kind: NotificationKind) => {
    // Previews use privacy-safe copy only — never invented dollar amounts.
    void sendLocalNotification(kind, lockScreenPrivacy, {}).catch(() => {
      Alert.alert('Notifications blocked', 'Enable notifications in system settings to preview lock-screen copy.');
    });
  };

  return (
    <Screen scroll keyboard edges={['bottom', 'left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="body" color="textSecondary">
        OWEVIA supports Apple Push Notification service on iOS and Firebase Cloud Messaging on Android. Sensitive
        amounts stay off the lock screen unless you opt in. Previews never invent financial figures.
      </AppText>

      <View style={styles.stack}>
        {OPTIONS.map((option) => {
          const selected = option.value === lockScreenPrivacy;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => void setPrivacy(option.value)}
              style={[
                styles.option,
                {
                  backgroundColor: theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}>
              <AppText variant="bodyStrong">{option.title}</AppText>
              <AppText variant="caption" color="textSecondary">
                {option.body}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <AppText variant="caption" color="textTertiary">
          Delivery
        </AppText>
        <AppText variant="body">{tokenState}</AppText>
      </Card>

      {pushDenied ? (
        <Button label="Open notification settings" onPress={() => void Linking.openSettings()} />
      ) : null}

      <Button label="Refresh push registration" variant="secondary" onPress={refreshPushState} />

      <Button label="Preview recovery alert" onPress={() => preview('recovery')} />
      <Button label="Preview expiring credit" variant="secondary" onPress={() => preview('credit')} />
      <Button label="Preview request attention" variant="ghost" onPress={() => preview('request')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.lg,
    paddingBottom: 36,
    gap: Spacing.md,
  },
  stack: {
    gap: Spacing.md,
  },
  option: {
    borderWidth: 1.5,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: 6,
  },
});
