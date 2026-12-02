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
import { isGmailOAuthConfigured } from '@/services/recovery';
import { gmailSource } from '@/types/recovery';

export default function ConnectGmailScreen() {
  const { connectGmailAccount, disconnectGmailAccount, sources } = useRecovery();
  const [busy, setBusy] = useState(false);
  const connected = gmailSource(sources);

  const connect = async () => {
    if (!isGmailOAuthConfigured()) {
      Alert.alert(
        'Gmail is not configured',
        'Enable the Gmail API, add the Web client redirect URI https://cjyvdfrpbvqelfdimwui.supabase.co/functions/v1/gmail-oauth-callback, and deploy the Gmail functions. OWEVIA will not pretend a mailbox was connected.',
      );
      return;
    }
    setBusy(true);
    try {
      await connectGmailAccount();
      void haptic('success');
      Alert.alert(
        'Gmail connected',
        'OWEVIA now has read-only access to this mailbox. Nothing has been scanned yet.',
      );
      router.replace('/(app)/(tabs)');
    } catch (error) {
      Alert.alert('Could not connect Gmail', error instanceof Error ? error.message : 'Try again.');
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
        <MailProviderHero provider="gmail" />
        <AppText variant="title" style={styles.center}>
          Connect Gmail
        </AppText>
        <AppText variant="body" color="textSecondary" style={styles.center}>
          Separate from Google sign-in. OWEVIA only reads mail you authorize on the server.
        </AppText>
      </LinearGradient>

      <View style={styles.bullets}>
        <TrustBullet icon="shield" title="Read-only access" body="gmail.readonly — receipts, refunds, subscriptions, credits. OWEVIA cannot send, delete, or change your mail." />
        <TrustBullet icon="mail" title="Your password stays with Google" body="OWEVIA never asks for or stores your Gmail password." />
        <TrustBullet
          icon="check"
          title="Allow mail access"
          body="When Google asks, leave mail access turned on. If you uncheck it, OWEVIA cannot scan and you will need to reconnect."
        />
        <TrustBullet
          icon="shield"
          title="If Google says it has not verified this app"
          body="That is Google's warning, not an OWEVIA error. Tap Advanced, then tap Go to cjyvdfrpbvqelfdimwui.supabase.co (unsafe). Do not tap Back to safety — that cancels connect. Then allow View your email messages (read-only)."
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
          No mailbox connected yet. Home will stay empty until you connect and scan.
        </AppText>
      )}

      <Button label={busy ? 'Connecting…' : connected ? 'Reconnect Gmail' : 'Connect Gmail'} loading={busy} breathe={!connected} onPress={() => void connect()} />
      {connected ? (
        <Button
          label="Disconnect Gmail"
          variant="secondary"
          onPress={() => {
            Alert.alert('Disconnect Gmail', 'This revokes mailbox access and stops future scans.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Disconnect',
                style: 'destructive',
                onPress: () => {
                  void (async () => {
                    try {
                      await disconnectGmailAccount();
                      void haptic('light');
                      Alert.alert('Gmail disconnected', 'OWEVIA no longer has mailbox access.');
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
