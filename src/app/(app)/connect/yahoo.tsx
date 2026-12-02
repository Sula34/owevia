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
import { yahooSource } from '@/types/recovery';

export default function ConnectYahooScreen() {
  const { connectYahooAccount, disconnectYahooAccount, sources } = useRecovery();
  const [busy, setBusy] = useState(false);
  const connected = yahooSource(sources);

  const connect = async () => {
    setBusy(true);
    try {
      await connectYahooAccount();
      void haptic('success');
      Alert.alert(
        'Yahoo Mail connected',
        'OWEVIA now has read-only access to this mailbox. Nothing has been scanned yet.',
      );
      router.replace('/(app)/(tabs)');
    } catch (error) {
      Alert.alert('Could not connect Yahoo Mail', error instanceof Error ? error.message : 'Try again.');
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
        <MailProviderHero provider="yahoo" />
        <AppText variant="title" style={styles.center}>
          Connect Yahoo Mail
        </AppText>
        <AppText variant="body" color="textSecondary" style={styles.center}>
          Read-only. Separate from signing in to OWEVIA. Yahoo login can work, but Yahoo still has to approve mail read before OWEVIA can scan refunds. Until then, use Outlook or Hotmail.
        </AppText>
      </LinearGradient>

      <View style={styles.bullets}>
        <TrustBullet
          icon="shield"
          title="Read-only access"
          body="mail-r — receipts, refunds, subscriptions, credits. OWEVIA cannot send, delete, or change your mail."
        />
        <TrustBullet
          icon="mail"
          title="Your password stays with Yahoo"
          body="OWEVIA never asks for or stores your Yahoo password."
        />
        <TrustBullet
          icon="check"
          title="Yahoo approval"
          body="Yahoo hides mail-r from normal developer apps. Until Yahoo approves OWEVIA for Mail API access, Connect Yahoo cannot scan refunds. Outlook and Hotmail work now."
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
          No Yahoo mailbox connected yet. Free includes one mailbox.
        </AppText>
      )}

      <Button
        label={busy ? 'Connecting…' : connected ? 'Reconnect Yahoo Mail' : 'Connect Yahoo Mail'}
        loading={busy}
        breathe={!connected}
        onPress={() => void connect()}
      />
      {connected ? (
        <Button
          label="Disconnect Yahoo Mail"
          variant="secondary"
          onPress={() => {
            Alert.alert('Disconnect Yahoo Mail', 'This revokes mailbox access and stops future scans.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Disconnect',
                style: 'destructive',
                onPress: () => {
                  void (async () => {
                    try {
                      await disconnectYahooAccount();
                      void haptic('light');
                      Alert.alert('Yahoo Mail disconnected', 'OWEVIA no longer has mailbox access.');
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
