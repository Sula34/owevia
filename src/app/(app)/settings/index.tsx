import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { MailProviderStrip } from '@/components/mail/MailProviderLogos';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';

export default function SettingsScreen() {
  const scheme = useResolvedScheme();

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Settings</AppText>
      <Card onPress={() => router.push('/settings/plan')}>
        <AppText variant="bodyStrong">Subscription</AppText>
        <AppText variant="caption" color="textSecondary">
          Free, Plus, and Pro. Upgrade through the App Store.
        </AppText>
      </Card>
      <Card onPress={() => router.push('/connect/mail')}>
        <View style={styles.mailbox}>
          <AppText variant="bodyStrong">Connected accounts</AppText>
          <AppText variant="caption" color="textSecondary">
            Gmail, Outlook, Hotmail, and Yahoo Mail.
          </AppText>
          <MailProviderStrip size={28} />
        </View>
      </Card>
      <Card onPress={() => router.push('/settings/notifications')}>
        <AppText variant="bodyStrong">Notifications</AppText>
        <AppText variant="caption" color="textSecondary">
          Lock-screen privacy and push delivery.
        </AppText>
      </Card>
      <Card onPress={() => router.push('/settings/privacy')}>
        <AppText variant="bodyStrong">Privacy & security</AppText>
        <AppText variant="caption" color="textSecondary">
          Gmail access, disconnect, and privacy policy.
        </AppText>
      </Card>
      <Card onPress={() => router.push('/settings/legal')}>
        <AppText variant="bodyStrong">Legal & Support</AppText>
        <AppText variant="caption" color="textSecondary">
          Privacy policy, terms, FAQ, support, and account deletion.
        </AppText>
      </Card>
      <AppText variant="caption" color="textTertiary">
        Appearance follows the system ({scheme} mode). About OWEVIA 1.0.0.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.md,
  },
  mailbox: {
    gap: 6,
  },
});
