import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { haptic } from '@/lib/haptics';
import { localDraftFromOpportunity } from '@/services/recovery/actions';

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOpportunity, prepareRequest } = useRecovery();
  const [copied, setCopied] = useState(false);
  const item = id ? getOpportunity(id) : undefined;

  if (!item) {
    return (
      <Screen>
        <AppText variant="title">Request not found</AppText>
        <AppText variant="body" color="textSecondary">
          There is no request {id ? `for ${id}` : 'at this link'}.
        </AppText>
      </Screen>
    );
  }

  const draft = item.draftRequest || localDraftFromOpportunity(item);

  const copy = async () => {
    await Clipboard.setStringAsync(draft);
    setCopied(true);
    void haptic('success');
  };

  const openMerchant = async () => {
    const url = item.merchant.domain
      ? item.merchant.domain.startsWith('http')
        ? item.merchant.domain
        : `https://${item.merchant.domain}`
      : null;
    if (!url) {
      Alert.alert('Merchant page unavailable', 'No merchant web address was found in the source message.');
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Merchant page unavailable', 'The merchant link could not be opened on this device.');
    }
  };

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Prepared request</AppText>
      <AppText variant="body" color="textSecondary">
        Review this draft, then copy it or open the merchant yourself. OWEVIA will not send it for you.
      </AppText>
      <Card>
        <AppText variant="caption" color="textTertiary">
          {item.merchant.name}
        </AppText>
        <AppText variant="body" style={styles.draft}>
          {draft}
        </AppText>
      </Card>
      <View style={styles.actions}>
        <Button label={copied ? 'Copied' : 'Copy Request'} onPress={() => void copy()} />
        <Button label="Open Merchant" variant="secondary" onPress={() => void openMerchant()} />
        <Button
          label="Track recovery"
          variant="ghost"
          onPress={() => {
            void prepareRequest(item.id);
            router.push(`/recovery/${item.id}/track`);
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.lg,
  },
  draft: {
    marginTop: Spacing.md,
  },
  actions: {
    gap: Spacing.md,
  },
});
