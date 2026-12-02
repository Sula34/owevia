import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';
import { confirmDeleteAccount } from '@/lib/legal-actions';

export default function DeleteAccountScreen() {
  const { user, signOut } = useSession();
  const [busy, setBusy] = useState(false);

  const removeAccount = () => {
    Alert.alert(
      'Delete account',
      `This permanently deletes ${user?.email ?? 'your OWEVIA account'} and cannot be undone.\n\nThe following will be removed from OWEVIA servers:\n\n• OWEVIA account and authentication\n• Connected Gmail tokens and connection records\n• Imported Gmail messages and purchases\n• Recovery opportunities\n• Activity history\n• Ask OWEVIA chat history\n• Plan and notification records\n\nGoogle OAuth tokens for connected Gmail will be revoked. Data held by Apple, Google, or OpenAI under their own policies is not controlled by OWEVIA.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await confirmDeleteAccount(signOut);
            } catch (error) {
              Alert.alert('Could not delete account', error instanceof Error ? error.message : 'Try again.');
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
      <View style={styles.header}>
        <AppText variant="title">Delete My Account</AppText>
        <AppText variant="caption" color="textSecondary">
          Permanently remove your OWEVIA account and associated server-side data.
        </AppText>
      </View>

      <Card>
        <AppText variant="bodyStrong">Signed in as</AppText>
        <AppText variant="caption" color="textSecondary" style={styles.body}>
          {user?.email ?? 'Unknown account'}
        </AppText>
      </Card>

      <Card>
        <AppText variant="bodyStrong">What will be deleted</AppText>
        <AppText variant="caption" color="textSecondary" style={styles.body}>
          • OWEVIA account{'\n'}
          • Connected Gmail data and OAuth tokens{'\n'}
          • Imported messages and purchases{'\n'}
          • Recovery opportunities{'\n'}
          • Activity history{'\n'}
          • Ask OWEVIA chat history{'\n'}
          • Account and plan information
        </AppText>
      </Card>

      <AppText variant="caption" color="textTertiary">
        Account deletion is confirmed by the OWEVIA server before you are signed out. To remove imported data but keep your account, use Delete My Data instead.
      </AppText>

      <Button label="Delete my account" variant="ghost" loading={busy} disabled={busy} onPress={removeAccount} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 48,
    gap: Spacing.lg,
  },
  header: {
    gap: Spacing.sm,
  },
  body: {
    marginTop: Spacing.sm,
    lineHeight: 21,
  },
});
