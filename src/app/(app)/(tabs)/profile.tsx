import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { MailProviderStrip } from '@/components/mail/MailProviderLogos';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { useSession } from '@/context/session';
import { useLayout } from '@/hooks/use-layout';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { providerLabel } from '@/lib/auth';
import { formatRelativeDate } from '@/lib/format';
import { planLabel, planSummary } from '@/lib/plan';
import { connectedMailbox } from '@/types/recovery';

export default function ProfileScreen() {
  const { user, signOut } = useSession();
  const { sources, plan, scanAvailable, nextScanAt } = useRecovery();
  const scheme = useResolvedScheme();
  const layout = useLayout();
  const mailbox = connectedMailbox(sources);

  return (
    <Screen scroll contentContainerStyle={[styles.content, { paddingBottom: layout.tabBarInset }]}>
      <AppText variant="display">Profile</AppText>
      <Card>
        <AppText variant="title">{user?.name}</AppText>
        <AppText variant="body" color="textSecondary">
          {user?.email}
        </AppText>
        <AppText variant="caption" color="textTertiary">
          Signed in with {user ? providerLabel(user.provider) : '—'}
        </AppText>
      </Card>

      <Card onPress={() => router.push('/settings/plan')}>
        <AppText variant="bodyStrong">Your plan: {planLabel(plan)}</AppText>
        <AppText variant="caption" color="textSecondary">
          {planSummary(plan)}
        </AppText>
        <AppText variant="caption" color="textTertiary">
          {plan === 'plus'
            ? 'Plus is active.'
            : scanAvailable
              ? 'Upgrade to Plus when App Store billing is live.'
              : nextScanAt
                ? `Next Free scan ${formatRelativeDate(nextScanAt).toLowerCase()}.`
                : 'Upgrade to Plus when App Store billing is live.'}
        </AppText>
      </Card>

      <Card onPress={() => router.push('/connect/mail')}>
        <View style={styles.mailbox}>
          <AppText variant="bodyStrong">Mailboxes</AppText>
          <AppText variant="caption" color="textSecondary">
            {mailbox
              ? `Connected · ${mailbox.accountEmail}`
              : 'Not connected. Gmail, Outlook, Hotmail, or Yahoo Mail.'}
          </AppText>
          {!mailbox ? <MailProviderStrip size={28} /> : null}
        </View>
      </Card>

      <Card onPress={() => router.push('/ask')}>
        <AppText variant="bodyStrong">Ask OWEVIA</AppText>
        <AppText variant="caption" color="textSecondary">
          Questions about your stored recoveries only. No invented money.
        </AppText>
      </Card>

      <Card onPress={() => router.push('/settings')}>
        <AppText variant="bodyStrong">Settings</AppText>
        <AppText variant="caption" color="textSecondary">
          Subscription, notifications, and privacy controls.
        </AppText>
      </Card>

      <Card onPress={() => router.push('/settings/legal')}>
        <AppText variant="bodyStrong">Legal & Support</AppText>
        <AppText variant="caption" color="textSecondary">
          Privacy policy, terms, FAQ, support, and account deletion.
        </AppText>
      </Card>

      <Card onPress={() => router.push('/settings/notifications')}>
        <AppText variant="bodyStrong">Notifications & lock screen</AppText>
        <AppText variant="caption" color="textSecondary">
          Choose whether recovery amounts can appear on a locked device.
        </AppText>
      </Card>

      <View style={styles.meta}>
        <AppText variant="caption" color="textTertiary">
          Appearance follows the system ({scheme} mode).
        </AppText>
      </View>

      <Button
        label="Sign out"
        variant="secondary"
        onPress={async () => {
          try {
            await signOut();
            router.replace('/auth');
          } catch {
            Alert.alert('Sign out failed', 'Try again.');
          }
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 28,
    gap: Spacing.lg,
  },
  meta: {
    gap: Spacing.sm,
  },
  mailbox: {
    gap: 6,
  },
});
