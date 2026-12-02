import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { useLayout } from '@/hooks/use-layout';
import { formatCurrency } from '@/lib/format';

export default function CreditsScreen() {
  const { credits } = useRecovery();
  const layout = useLayout();

  return (
    <Screen scroll contentContainerStyle={[styles.content, { paddingBottom: layout.tabBarInset }]}>
      <AppText variant="display">Credits</AppText>
      {credits.length === 0 ? (
        <EmptyState
          visual="credits"
          title="No credits found yet"
          body="When OWEVIA finds unused credits in your connected accounts, they'll appear here. Empty means none were found yet — not that money is waiting."
        />
      ) : (
        <View style={styles.list}>
          {credits.map((item) => (
            <Card
              key={item.id}
              onPress={item.opportunityId ? () => router.push(`/recovery/${item.opportunityId}`) : undefined}>
              <AppText variant="bodyStrong">{item.merchantName}</AppText>
              <AppText variant="title">{formatCurrency(item.amount)}</AppText>
              <AppText variant="caption" color="textSecondary">
                From {item.source}. Confirm the remaining balance with the merchant.
              </AppText>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 28,
    gap: Spacing.md,
  },
  list: {
    gap: Spacing.md,
  },
});
