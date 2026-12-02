import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { gmailSource } from '@/types/recovery';

export default function PrivacyScreen() {
  const { sources, disconnectGmailAccount } = useRecovery();
  const gmail = gmailSource(sources);
  const [busy, setBusy] = useState(false);

  const disconnect = () => {
    Alert.alert(
      'Disconnect Gmail',
      'OWEVIA will revoke Gmail access and stop future scans. Previously imported messages and recoveries stay on OWEVIA servers until you delete imported data or delete your account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await disconnectGmailAccount();
              Alert.alert('Gmail disconnected', 'OWEVIA no longer has mailbox access.');
            } catch (error) {
              Alert.alert('Could not disconnect', error instanceof Error ? error.message : 'Try again.');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Privacy & security</AppText>
      <Card onPress={() => router.push('/settings/privacy-policy')}>
        <AppText variant="bodyStrong">Privacy Policy</AppText>
        <AppText variant="caption" color="textSecondary">
          Full policy covering Gmail, data storage, AI processing, and your rights.
        </AppText>
      </Card>
      <Card>
        <AppText variant="bodyStrong">What OWEVIA accesses</AppText>
        <AppText variant="caption" color="textSecondary">
          Gmail is read-only through Google OAuth. OWEVIA does not send, delete, or change mail. OAuth tokens are stored server-side. OWEVIA never asks for your Gmail password.
        </AppText>
      </Card>
      <Card>
        <AppText variant="bodyStrong">Connected Gmail</AppText>
        <AppText variant="caption" color="textSecondary">
          {gmail ? gmail.accountEmail : 'No mailbox is connected.'}
        </AppText>
      </Card>
      <Button
        label={gmail ? 'Disconnect Gmail' : 'Gmail is not connected'}
        variant="secondary"
        disabled={!gmail || busy}
        loading={busy}
        onPress={disconnect}
      />
      <Card onPress={() => router.push('/settings/legal')}>
        <AppText variant="bodyStrong">Legal & Support</AppText>
        <AppText variant="caption" color="textSecondary">
          Delete imported data, delete your account, FAQ, and contact support.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.lg,
  },
});
