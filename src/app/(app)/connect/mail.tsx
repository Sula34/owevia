import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { MailProviderRowIcons, MailProviderStrip } from '@/components/mail/MailProviderLogos';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { gmailSource, outlookSource, yahooSource } from '@/types/recovery';

export default function ConnectMailScreen() {
  const { sources } = useRecovery();
  const gmail = gmailSource(sources);
  const outlook = outlookSource(sources);
  const yahoo = yahooSource(sources);

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Connect a mailbox</AppText>
      <AppText variant="body" color="textSecondary">
        Pick the mail you use. OWEVIA scans mail you authorize. Read-only. No passwords stored.
      </AppText>
      <MailProviderStrip size={32} />
      <Card onPress={() => router.push('/connect/gmail')}>
        <View style={styles.row}>
          <MailProviderRowIcons provider="gmail" />
          <View style={styles.copy}>
            <AppText variant="bodyStrong">Gmail</AppText>
            <AppText variant="caption" color="textSecondary">
              {gmail
                ? `Connected · ${gmail.accountEmail}`
                : 'Google mail. Google may show an unverified-app warning until verification finishes.'}
            </AppText>
          </View>
        </View>
      </Card>
      <Card onPress={() => router.push('/connect/outlook')}>
        <View style={styles.row}>
          <MailProviderRowIcons provider="outlook" />
          <View style={styles.copy}>
            <AppText variant="bodyStrong">Outlook / Hotmail</AppText>
            <AppText variant="caption" color="textSecondary">
              {outlook
                ? `Connected · ${outlook.accountEmail}`
                : 'Outlook, Hotmail, live.com, and Microsoft 365 mail. Same Microsoft sign-in.'}
            </AppText>
          </View>
        </View>
      </Card>
      <Card onPress={() => router.push('/connect/yahoo')}>
        <View style={styles.row}>
          <MailProviderRowIcons provider="yahoo" />
          <View style={styles.copy}>
            <AppText variant="bodyStrong">Yahoo Mail</AppText>
            <AppText variant="caption" color="textSecondary">
              {yahoo
                ? `Connected · ${yahoo.accountEmail}`
                : 'Yahoo Mail. Yahoo may require extra developer approval before read access works.'}
            </AppText>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
