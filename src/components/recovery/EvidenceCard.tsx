import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Spacing } from '@/constants/theme';
import { formatLongDate, formatMoneyOrUnknown } from '@/lib/format';
import type { Evidence } from '@/types/recovery';

export function EvidenceCard({ evidence }: { evidence: Evidence }) {
  const rows = [
    { label: 'Purchase date', value: formatLongDate(evidence.purchaseDate) },
    { label: 'Merchant', value: evidence.merchantName || 'Unable to determine' },
    { label: 'Order / reference', value: evidence.orderReference || 'Unable to determine' },
    { label: 'Purchase amount', value: formatMoneyOrUnknown(evidence.purchaseAmount) },
    { label: 'Source', value: evidence.source },
  ];

  return (
    <Card>
      <AppText variant="label" color="textSecondary">
        Evidence
      </AppText>
      <View style={styles.list}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <AppText variant="caption" color="textSecondary">
              {row.label}
            </AppText>
            <AppText variant="bodyStrong">{row.value}</AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  row: {
    gap: 2,
  },
});
