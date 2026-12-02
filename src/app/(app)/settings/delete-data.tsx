import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { confirmPurgeImportedData, showPurgeSuccessAlert } from '@/lib/legal-actions';

export default function DeleteDataScreen() {
  const { refresh } = useRecovery();
  const [busy, setBusy] = useState(false);

  const purge = () => {
    Alert.alert(
      'Delete imported data',
      'This permanently removes from OWEVIA servers:\n\n• Stored Gmail messages\n• Extracted purchases\n• Recovery opportunities\n• Scan history\n• Activity events\n• Ask OWEVIA chat history\n\nYour OWEVIA account and Gmail connection will remain unless you disconnect Gmail or delete your account.\n\nThis cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete data',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await confirmPurgeImportedData(refresh);
              showPurgeSuccessAlert();
            } catch (error) {
              Alert.alert('Could not delete data', error instanceof Error ? error.message : 'Try again.');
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
        <AppText variant="title">Delete My Data</AppText>
        <AppText variant="caption" color="textSecondary">
          Remove imported Gmail and recovery data from OWEVIA servers while keeping your account.
        </AppText>
      </View>

      <Card>
        <AppText variant="bodyStrong">What will be deleted</AppText>
        <AppText variant="caption" color="textSecondary" style={styles.body}>
          • Stored Gmail message records{'\n'}
          • Extracted purchase data{'\n'}
          • Recovery opportunities{'\n'}
          • Scan jobs and progress{'\n'}
          • Activity timeline events{'\n'}
          • Ask OWEVIA chat history
        </AppText>
      </Card>

      <Card>
        <AppText variant="bodyStrong">What stays</AppText>
        <AppText variant="caption" color="textSecondary" style={styles.body}>
          • Your OWEVIA login and profile{'\n'}
          • Gmail OAuth connection (unless you disconnect separately){'\n'}
          • Push notification token and plan settings
        </AppText>
      </Card>

      <AppText variant="caption" color="textTertiary">
        Deletion is confirmed by the OWEVIA server before success is shown. Disconnect Gmail in Privacy & security to revoke mailbox access without deleting your account.
      </AppText>

      <Button label="Delete imported data" variant="secondary" loading={busy} disabled={busy} onPress={purge} />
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
