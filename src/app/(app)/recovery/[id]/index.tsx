import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { EvidenceCard } from '@/components/recovery/EvidenceCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { StatusChip } from '@/components/ui/StatusChip';
import { Brand, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { formatMoneyOrUnknown, formatSignedCurrency } from '@/lib/format';
import { useMotionProfile } from '@/lib/motion';
import type { RecoveryStatus } from '@/types/recovery';

export default function OpportunityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOpportunity, dismissOpportunity } = useRecovery();
  const { reducedMotion } = useMotionProfile();
  const item = id ? getOpportunity(id) : undefined;

  if (!item) {
    return (
      <Screen>
        <AppText variant="title">Opportunity not found</AppText>
        <AppText variant="body" color="textSecondary">
          This opportunity is not in your account.
        </AppText>
      </Screen>
    );
  }

  const amount = item.potentialAmount;
  const evidence = item.evidence;
  const cta = actionForStatus(item.status);

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <Animated.View {...(!reducedMotion ? { entering: FadeInDown.duration(360) } : null)} style={styles.hero}>
        <AppText variant="label" color="textSecondary">
          {item.merchant.name}
        </AppText>
        <AppText variant="title">Potential recovery</AppText>
        <AppText variant="amount" style={{ color: Brand.blueDeep }}>
          {amount == null ? 'Unable to determine' : formatMoneyOrUnknown(amount)}
        </AppText>
        <StatusChip status={item.status} label={item.statusLabel} />
      </Animated.View>

      <Card>
        <AppText variant="label" color="textSecondary">
          What we found
        </AppText>
        <View style={styles.facts}>
          <Fact label="Purchase detected" value={formatMoneyOrUnknown(evidence.purchaseAmount)} />
          {evidence.currentAmount != null ? (
            <Fact label="Later related amount" value={formatMoneyOrUnknown(evidence.currentAmount)} />
          ) : null}
          {evidence.currentAmount != null && amount != null ? (
            <Fact label="Potential difference" value={formatSignedCurrency(amount)} />
          ) : null}
        </View>
        <AppText variant="caption" color="textTertiary">
          Source: {evidence.source}
        </AppText>
      </Card>

      <Card>
        <AppText variant="label" color="textSecondary">
          Why this matters
        </AppText>
        <AppText variant="body" style={styles.block}>
          {item.whyItMatters}
        </AppText>
        <AppText variant="caption" color="textTertiary">
          This is a possible opportunity. Eligibility depends on the merchant’s current policy and is not verified.
        </AppText>
      </Card>

      <EvidenceCard evidence={evidence} />

      <Button label={cta.label} onPress={() => router.push(cta.href(item.id))} />
      <Button label="Ask OWEVIA about this" variant="secondary" onPress={() => router.push('/ask')} />
      {item.status !== 'dismissed' && item.status !== 'recovered' ? (
        <Button
          label="This is not eligible"
          variant="ghost"
          onPress={() => {
            void dismissOpportunity(item.id).then(() => router.back());
          }}
        />
      ) : null}
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

function actionForStatus(status: RecoveryStatus) {
  switch (status) {
    case 'action_ready':
      return { label: 'View request', href: (id: string) => `/request/${id}` as const };
    case 'submitted':
    case 'waiting':
      return { label: 'Track recovery', href: (id: string) => `/recovery/${id}/track` as const };
    case 'recovered':
      return { label: 'View recovery', href: (id: string) => `/recovery/${id}/success` as const };
    case 'not_eligible':
      return { label: 'View status', href: (id: string) => `/recovery/${id}/track` as const };
    default:
      return { label: 'Review Recovery', href: (id: string) => `/recovery/${id}/review` as const };
  }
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
  facts: {
    gap: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  fact: {
    gap: 2,
  },
  block: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
});
