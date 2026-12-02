import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';

export default function ReviewRecoveryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOpportunity, markReviewed, prepareRequest } = useRecovery();
  const item = id ? getOpportunity(id) : undefined;

  useEffect(() => {
    if (id) void markReviewed(id);
  }, [id, markReviewed]);

  if (!item) {
    return (
      <Screen>
        <AppText variant="title">Opportunity not found</AppText>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Review {item.merchant.name}</AppText>
      <Card>
        <AppText variant="body">
          OWEVIA can help you take the next step. You remain in control of the request.
        </AppText>
        <AppText variant="caption" color="textSecondary" style={styles.note}>
          Nothing is sent automatically. You can review a draft, copy it, and contact the merchant yourself.
        </AppText>
      </Card>
      <Button
        label="Prepare Request"
        onPress={() => {
          if (!id) return;
          void prepareRequest(id).then(() => router.push(`/request/${id}`));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.lg,
  },
  note: {
    marginTop: Spacing.md,
  },
});
