import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { CountUpAmount } from '@/components/recovery/CountUpAmount';
import { LogoPulse } from '@/components/recovery/LogoPulse';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Brand, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';

export default function RecoverySuccessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOpportunity } = useRecovery();
  const item = id ? getOpportunity(id) : undefined;
  const amount = item?.potentialAmount;

  useEffect(() => {
    if (item && item.status !== 'recovered') {
      router.replace(`/recovery/${id}/track`);
    }
  }, [id, item]);

  if (!item || item.status !== 'recovered') {
    return (
      <Screen>
        <AppText variant="body" color="textSecondary">
          Recovery has not been confirmed.
        </AppText>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <LogoPulse size={84} />
        <AppText variant="title">Money recovered</AppText>
        {amount != null ? (
          <CountUpAmount value={amount} signed durationMs={1000} style={{ color: Brand.mint }} />
        ) : (
          <AppText variant="body" color="textSecondary">
            Unable to determine
          </AppText>
        )}
        <AppText variant="body" color="textSecondary" style={styles.center}>
          {item.merchant.name}. This screen is shown only after a confirmed recovery in your account data.
        </AppText>
      </View>
      <Button label="Back to Home" onPress={() => router.replace('/(app)/(tabs)')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.xl,
    paddingBottom: 36,
    gap: Spacing.xxl,
    alignItems: 'stretch',
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  center: {
    textAlign: 'center',
  },
});
