import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { StatusChip } from '@/components/ui/StatusChip';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { confidenceForOpportunity, confidenceLabel } from '@/lib/confidence';
import { formatSignedCurrency } from '@/lib/format';
import { useMotionProfile } from '@/lib/motion';
import { kindLabel, type Opportunity } from '@/types/recovery';

const ACCENTS = [Brand.blue, Brand.cyan, Brand.purple, Brand.mint] as const;

function accentFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash + char.charCodeAt(0)) % ACCENTS.length;
  return ACCENTS[hash] ?? Brand.blue;
}

type OpportunityCardProps = {
  item: Opportunity;
  index?: number;
  onPress: () => void;
};

export function OpportunityCard({ item, index = 0, onPress }: OpportunityCardProps) {
  const { reducedMotion } = useMotionProfile();
  const accent = accentFor(item.merchant.id);
  const showAmount = item.potentialAmount != null;
  const confidence = confidenceForOpportunity(item);

  const body = (
    <Card onPress={onPress} style={styles.card}>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <View style={styles.row}>
        <View style={[styles.mark, { backgroundColor: `${accent}22` }]}>
          <AppText variant="bodyStrong" style={{ color: accent }}>
            {item.merchant.name.slice(0, 1)}
          </AppText>
        </View>
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <AppText variant="bodyStrong">{item.merchant.name}</AppText>
            <View style={[styles.kindBadge, { backgroundColor: `${accent}18` }]}>
              <AppText variant="caption" style={{ color: accent, fontWeight: '600' }}>
                {kindLabel(item.kind)}
              </AppText>
            </View>
          </View>
          <AppText variant="caption" color="textSecondary">
            {item.title || kindLabel(item.kind)}
          </AppText>
        </View>
        <View style={styles.meta}>
          {showAmount ? (
            <AppText variant="bodyStrong" style={{ color: Brand.blueDeep }}>
              {formatSignedCurrency(item.potentialAmount ?? 0)}
            </AppText>
          ) : (
            <AppText variant="caption" color="textSecondary">
              Review
            </AppText>
          )}
          <StatusChip status={item.status} label={item.statusLabel} />
        </View>
      </View>
      <AppText variant="caption" color="textSecondary" numberOfLines={2}>
        {item.explanation}
      </AppText>
      <AppText variant="caption" color="textTertiary">
        {confidenceLabel(confidence)}
      </AppText>
    </Card>
  );

  if (reducedMotion) return body;

  return (
    <Animated.View entering={FadeInDown.delay(index * 90).duration(420)}>
      {body}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
    overflow: 'hidden',
  },
  accent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: Radii.lg,
    borderBottomLeftRadius: Radii.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingLeft: Spacing.sm,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  kindBadge: {
    borderRadius: Radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  meta: {
    alignItems: 'flex-end',
    gap: 6,
  },
});
