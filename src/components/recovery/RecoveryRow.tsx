import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { StatusChip } from '@/components/ui/StatusChip';
import { Spacing } from '@/constants/theme';
import { formatCurrency, formatSignedCurrency } from '@/lib/format';
import { kindLabel, type Opportunity } from '@/types/recovery';

export function RecoveryRow({ item, onPress }: { item: Opportunity; onPress: () => void }) {
  const amount = item.potentialAmount;

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <AppText variant="bodyStrong">{item.merchant.name}</AppText>
          <AppText variant="caption" color="textSecondary">
            {kindLabel(item.kind)}
          </AppText>
        </View>
        <View style={styles.meta}>
          <AppText variant="bodyStrong">
            {amount == null ? 'Unable to determine' : item.status === 'recovered' ? formatSignedCurrency(amount) : formatCurrency(amount)}
          </AppText>
          <StatusChip status={item.status} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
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
  meta: {
    alignItems: 'flex-end',
    gap: 6,
  },
});
