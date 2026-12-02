import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { MailProviderHero } from '@/components/mail/MailProviderLogos';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TrustBullet } from '@/components/ui/TrustBullet';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { haptic } from '@/lib/haptics';
import { outlookSource } from '@/types/recovery';

export default function ConnectOutlookScreen() {
  const { connectOutlookAccount, disconnectOutlookAccount, sources } = useRecovery();
  const [busy, setBusy] = useState(false);
  const connected = outlookSource(sources);

  const connect = async () => {
    setBusy(true);
    try {
      await connectOutlookAccount();
      void haptic('success');
      Alert.alert(
        'Outlook connected',
        'OWEVIA now has read-only access to this Outlook or Hotmail mailbox. Run Find My Money to look for refunds and other recoveries.',
        [{ text: 'Find My Money', onPress: () => router.replace('/scan') }, { text: 'Later', onPress: () => router.replace('/(app)/(tabs)') }],
      );
    } catch (error) {
      Alert.alert('Could not connect Outlook', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={[`${Brand.blue}18`, `${Brand.cyan}08`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <MailProviderHero provider="outlook" />
        <AppText variant="title" style={styles.center}>
          Connect Outlook
        </AppText>
        <AppText variant="body" color="textSecondary" style={styles.center}>
          Outlook, Hotmail, live.com, and Microsoft 365 mail. Read-only. Separate from signing in to OWEVIA.
        </AppText>
      </LinearGradient>

      <View style={styles.bullets}>
        <TrustBullet
          icon="shield"
          title="Read-only access"
          body="Mail.Read — receipts, refunds, subscriptions, credits. OWEVIA cannot send, delete, or change your mail."
        />
        <TrustBullet
          icon="mail"
          title="Your password stays with Microsoft"
          body="OWEVIA never asks for or stores your Outlook or Hotmail password."
        />
        <TrustBullet
          icon="check"
          title="Allow mail access"
          body="When Microsoft asks, allow Read your mail. If you skip it, OWEVIA cannot scan."
        />
      </View>

      {connected ? (
        <View style={[styles.connected, { borderColor: `${Brand.mint}44`, backgroundColor: `${Brand.mint}12` }]}>
          <AppText variant="bodyStrong">Connected</AppText>
          <AppText variant="caption" color="textSecondary">
            {connected.accountEmail}
          </AppText>
        </View>
      ) : (
        <AppText variant="caption" color="textTertiary" style={styles.center}>
          No Outlook mailbox connected yet. Free includes one mailbox. Plus/Pro can add another.
        </AppText>
      )}

      <Button
        label={busy ? 'Connecting…' : connected ? 'Reconnect Outlook' : 'Connect Outlook / Hotmail'}
        loading={busy}
        breathe={!connected}
        onPress={() => void connect()}
      />
      {connected ? (
        <Button
          label="Disconnect Outlook"
          variant="secondary"
          onPress={() => {
            Alert.alert('Disconnect Outlook', 'This revokes mailbox access and stops future scans.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Disconnect',
                style: 'destructive',
                onPress: () => {
                  void (async () => {
                    try {
                      await disconnectOutlookAccount();
                      void haptic('light');
                      Alert.alert('Outlook disconnected', 'OWEVIA no longer has mailbox access.');
                    } catch (error) {
                      Alert.alert('Could not disconnect', error instanceof Error ? error.message : 'Try again.');
                    }
                  })();
                },
              },
            ]);
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
    borderRadius: Radii.xl,
  },
  center: {
    textAlign: 'center',
  },
  bullets: {
    gap: Spacing.sm,
  },
  connected: {
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: 4,
  },
});
