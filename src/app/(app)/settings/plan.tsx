t import { Alert, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Radii, Spacing } from '@/constants/theme';
import { LEGAL_PUBLIC_URLS } from '@/content/legal-contact';
import { useRecovery } from '@/context/recovery';
import { useBilling } from '@/hooks/use-billing';
import { useTheme } from '@/hooks/use-theme';
import { STORE_PRODUCTS, displayPrice, type StoreProductId } from '@/lib/billing';
import { formatLongDate, formatRelativeDate } from '@/lib/format';
import { PLAN_LIMITS, planLabel, planSummary } from '@/lib/plan';

const STORE_NAME = Platform.OS === 'android' ? 'Google Play' : 'the App Store';
const BILLING_ACCOUNT = Platform.OS === 'android' ? 'Google Play' : 'Apple';
const CANCEL_PATH =
  Platform.OS === 'android'
    ? 'Google Play → Payments & subscriptions'
    : 'iPhone Settings → Apple ID → Subscriptions';

const ROWS: { label: string; free: string; plus: string; pro: string }[] = [
  { label: 'Gmail accounts', free: '1', plus: '2', pro: '3' },
  { label: 'Find My Money', free: '1 scan / 7 days', plus: 'Unlimited', pro: 'Unlimited' },
  { label: 'Lookback', free: '90 days', plus: '24 months', pro: '24 months' },
  { label: 'Ask OWEVIA', free: '15/day', plus: '60/day', pro: '120/day' },
  { label: 'Find types', free: 'Basic', plus: 'Credits + warranty', pro: 'Those + monitoring' },
];

export default function PlanScreen() {
  const theme = useTheme();
  const { plan, scanAvailable, nextScanAt, refresh } = useRecovery();
  const billing = useBilling(refresh);

  const purchase = async (productId: StoreProductId) => {
    try {
      await billing.purchasePlan(productId);
      Alert.alert('Subscription active', 'Your OWEVIA plan will update after Apple confirms the purchase.');
    } catch (error) {
      if (error && typeof error === 'object' && (error as { code?: string }).code === 'user-cancelled') {
        return;
      }
      Alert.alert('Could not subscribe', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const restore = async () => {
    try {
      await billing.restorePurchases();
      Alert.alert('Purchases restored', 'Your OWEVIA plan has been refreshed from the App Store.');
    } catch (error) {
      Alert.alert('Restore purchases', error instanceof Error ? error.message : 'No active subscription was found.');
    }
  };

  const plusMonthly = displayPrice(STORE_PRODUCTS.plusMonthly, billing.localizedPrice(STORE_PRODUCTS.plusMonthly));
  const plusYearly = displayPrice(STORE_PRODUCTS.plusYearly, billing.localizedPrice(STORE_PRODUCTS.plusYearly));
  const proMonthly = displayPrice(STORE_PRODUCTS.proMonthly, billing.localizedPrice(STORE_PRODUCTS.proMonthly));
  const proYearly = displayPrice(STORE_PRODUCTS.proYearly, billing.localizedPrice(STORE_PRODUCTS.proYearly));

  const plusMonthlyReady = billing.productAvailable(STORE_PRODUCTS.plusMonthly);
  const plusYearlyReady = billing.productAvailable(STORE_PRODUCTS.plusYearly);
  const proMonthlyReady = billing.productAvailable(STORE_PRODUCTS.proMonthly);
  const proYearlyReady = billing.productAvailable(STORE_PRODUCTS.proYearly);
  const anyProductReady = billing.loadedProductIds.length > 0;

  const buyBusy = (productId: StoreProductId) =>
    billing.purchasing && billing.purchasingProductId === productId;

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Your plan</AppText>
      <AppText variant="body" color="textSecondary">
        {planLabel(plan)} · {planSummary(plan)}
      </AppText>

      {billing.error ? (
        <Card>
          <AppText variant="caption" color="textSecondary">
            {billing.error}
          </AppText>
        </Card>
      ) : null}

      {billing.loadingProducts ? (
        <Card>
          <AppText variant="bodyStrong">Loading App Store products…</AppText>
          <AppText variant="caption" color="textSecondary">
            Fetching live subscription titles and prices from {BILLING_ACCOUNT}.
          </AppText>
        </Card>
      ) : null}

      {!billing.loadingProducts && !anyProductReady ? (
        <Card>
          <AppText variant="bodyStrong">Subscriptions unavailable right now</AppText>
          <AppText variant="caption" color="textSecondary">
            OWEVIA could not load subscription products from {STORE_NAME} on this device. Purchase buttons stay hidden until {BILLING_ACCOUNT} returns real products. You can still use Free features.
          </AppText>
          <View style={styles.actions}>
            <Button label={`Refresh ${BILLING_ACCOUNT} products`} variant="secondary" onPress={() => void billing.refreshProducts()} />
          </View>
        </Card>
      ) : null}

      {!scanAvailable && nextScanAt ? (
        <Card>
          <AppText variant="bodyStrong">Next Free scan</AppText>
          <AppText variant="caption" color="textSecondary">
            {formatLongDate(nextScanAt)} ({formatRelativeDate(nextScanAt)}). Plus will remove this wait.
          </AppText>
        </Card>
      ) : null}

      <View style={[styles.compare, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        <View style={[styles.compareHead, { borderBottomColor: theme.border }]}>
          <AppText variant="caption" color="textTertiary" style={styles.colLabel}>
            Included
          </AppText>
          <AppText variant="caption" color="textTertiary" style={styles.colValue}>
            Free
          </AppText>
          <AppText variant="caption" color="textTertiary" style={styles.colValue}>
            Plus
          </AppText>
          <AppText variant="caption" color="textTertiary" style={styles.colValue}>
            Pro
          </AppText>
        </View>
        {ROWS.map((row) => (
          <View key={row.label} style={[styles.compareRow, { borderBottomColor: theme.border }]}>
            <AppText variant="caption" color="textSecondary" style={styles.colLabel}>
              {row.label}
            </AppText>
            <AppText variant="caption" style={styles.colValue}>
              {row.free}
            </AppText>
            <AppText variant="caption" style={styles.colValue}>
              {row.plus}
            </AppText>
            <AppText variant="caption" style={styles.colValue}>
              {row.pro}
            </AppText>
          </View>
        ))}
      </View>

      <Card style={plan === 'plus' ? { borderWidth: 1.5, borderColor: theme.primary } : undefined}>
        <AppText variant="subtitle">OWEVIA Plus</AppText>
        <AppText variant="title">
          {plusMonthly ?? `${BILLING_ACCOUNT} price`}
          {plusMonthly ? (
            <AppText variant="caption" color="textSecondary">
              {' '}
              / month
            </AppText>
          ) : null}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {plusYearly
            ? `or ${plusYearly} / year. Billed through ${BILLING_ACCOUNT}. Auto-renews until canceled in ${CANCEL_PATH}. OWEVIA does not take a cut of money you recover.`
            : `Billed through ${BILLING_ACCOUNT} when this product is available. Auto-renews until canceled. OWEVIA does not take a cut of money you recover.`}
        </AppText>
        <View style={styles.actions}>
          {plan === 'plus' ? (
            <AppText variant="bodyStrong">You are on Plus.</AppText>
          ) : (
            <>
              {plusMonthlyReady && plusMonthly ? (
                <Button
                  label={`Plus ${plusMonthly}/mo`}
                  loading={buyBusy(STORE_PRODUCTS.plusMonthly)}
                  disabled={billing.loadingProducts || billing.purchasing || billing.restoring}
                  onPress={() => void purchase(STORE_PRODUCTS.plusMonthly)}
                />
              ) : null}
              {plusYearlyReady && plusYearly ? (
                <Button
                  label={`Plus ${plusYearly}/yr`}
                  variant="secondary"
                  loading={buyBusy(STORE_PRODUCTS.plusYearly)}
                  disabled={billing.loadingProducts || billing.purchasing || billing.restoring}
                  onPress={() => void purchase(STORE_PRODUCTS.plusYearly)}
                />
              ) : null}
              {!plusMonthlyReady && !plusYearlyReady && anyProductReady ? (
                <AppText variant="caption" color="textTertiary">
                  Plus is not available from {STORE_NAME} on this device yet.
                </AppText>
              ) : null}
            </>
          )}
        </View>
      </Card>

      <Card style={plan === 'pro' ? { borderWidth: 1.5, borderColor: theme.primary } : undefined}>
        <AppText variant="subtitle">OWEVIA Pro</AppText>
        <AppText variant="title">
          {proMonthly ?? `${BILLING_ACCOUNT} price`}
          {proMonthly ? (
            <AppText variant="caption" color="textSecondary">
              {' '}
              / month
            </AppText>
          ) : null}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {proYearly
            ? `or ${proYearly} / year. Extra mailbox and higher Ask OWEVIA limits. Billed through ${BILLING_ACCOUNT}.`
            : `Extra mailbox and higher Ask OWEVIA limits. Billed through ${BILLING_ACCOUNT} when this product is available.`}
        </AppText>
        <View style={styles.actions}>
          {plan === 'pro' ? (
            <AppText variant="bodyStrong">You are on Pro.</AppText>
          ) : (
            <>
              {proMonthlyReady && proMonthly ? (
                <Button
                  label={`Pro ${proMonthly}/mo`}
                  loading={buyBusy(STORE_PRODUCTS.proMonthly)}
                  disabled={billing.loadingProducts || billing.purchasing || billing.restoring}
                  onPress={() => void purchase(STORE_PRODUCTS.proMonthly)}
                />
              ) : null}
              {proYearlyReady && proYearly ? (
                <Button
                  label={`Pro ${proYearly}/yr`}
                  variant="secondary"
                  loading={buyBusy(STORE_PRODUCTS.proYearly)}
                  disabled={billing.loadingProducts || billing.purchasing || billing.restoring}
                  onPress={() => void purchase(STORE_PRODUCTS.proYearly)}
                />
              ) : null}
              {!proMonthlyReady && !proYearlyReady && anyProductReady ? (
                <AppText variant="caption" color="textTertiary">
                  Pro is not available from {STORE_NAME} on this device yet.
                </AppText>
              ) : null}
            </>
          )}
        </View>
      </Card>

      <Button
        label="Restore purchases"
        variant="ghost"
        loading={billing.restoring}
        disabled={billing.purchasing || billing.restoring}
        onPress={() => void restore()}
      />

      <View style={[styles.note, { backgroundColor: theme.surfaceAlt, borderRadius: Radii.lg }]}>
        <AppText variant="caption" color="textSecondary">
          Subscriptions unlock OWEVIA features only. They do not guarantee recovered money. Payment is charged through {BILLING_ACCOUNT}. Subscriptions auto-renew unless canceled at least 24 hours before the end of the current period in {CANCEL_PATH}.
        </AppText>
        <AppText variant="caption" color="textTertiary">
          Free looks at {PLAN_LIMITS.free.maxMessages} relevant messages from the last {PLAN_LIMITS.free.lookbackDays} days.
        </AppText>
        <View style={styles.legalLinks}>
          <Pressable onPress={() => router.push('/settings/terms')} accessibilityRole="link">
            <AppText variant="caption" color="primary">
              Terms of Use
            </AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">
            ·
          </AppText>
          <Pressable onPress={() => router.push('/settings/privacy-policy')} accessibilityRole="link">
            <AppText variant="caption" color="primary">
              Privacy Policy
            </AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">
            ·
          </AppText>
          <Pressable onPress={() => void Linking.openURL(LEGAL_PUBLIC_URLS.terms)} accessibilityRole="link">
            <AppText variant="caption" color="primary">
              Web Terms
            </AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">
            ·
          </AppText>
          <Pressable onPress={() => void Linking.openURL(LEGAL_PUBLIC_URLS.privacy)} accessibilityRole="link">
            <AppText variant="caption" color="primary">
              Web Privacy
            </AppText>
          </Pressable>
        </View>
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
  compare: {
    borderWidth: 1,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  compareHead: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  compareRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colLabel: {
    flex: 1.15,
  },
  colValue: {
    flex: 1,
  },
  actions: {
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  note: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  legalLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
});
