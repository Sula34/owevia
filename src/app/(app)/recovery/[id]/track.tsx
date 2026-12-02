import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { RecoveryTimeline } from '@/components/recovery/RecoveryTimeline';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { StatusChip } from '@/components/ui/StatusChip';
import { Brand, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { formatMoneyOrUnknown } from '@/lib/format';

export default function RecoveryTrackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOpportunity, markUserSent, confirmRecovered } = useRecovery();
  const item = id ? getOpportunity(id) : undefined;

  if (!item) {
    return (
      <Screen>
        <AppText variant="title">Opportunity not found</AppText>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <AppText variant="title">{item.merchant.name}</AppText>
        <AppText variant="amount" style={{ color: Brand.blueDeep }}>
          {formatMoneyOrUnknown(item.potentialAmount)}
        </AppText>
        <StatusChip status={item.status} />
      </View>

      <Card>
        <RecoveryTimeline status={item.status} />
      </Card>

      <AppText variant="caption" color="textSecondary">
        OWEVIA does not submit requests to merchants and does not confirm that money was recovered unless you have
        independent confirmation.
      </AppText>

      {item.status === 'action_ready' || item.status === 'reviewed' || item.status === 'found' ? (
        <Button
          label="I've sent this request"
          onPress={() => {
            if (id) void markUserSent(id);
          }}
        />
      ) : null}

      {item.status === 'waiting' || item.status === 'submitted' ? (
        <>
          <AppText variant="body" color="textSecondary">
            You marked this request as sent. Waiting does not mean the merchant agreed or that money was recovered.
          </AppText>
          <Button
            label="I confirmed I received this money"
            variant="secondary"
            onPress={() => {
              if (id) void confirmRecovered(id);
            }}
          />
        </>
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
    gap: Spacing.sm,
  },
});
