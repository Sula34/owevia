import { invokeFunction } from '@/lib/functions';
import {
  PLUS_PRICE_MONTHLY,
  PLUS_PRICE_YEARLY,
  PRO_PRICE_MONTHLY,
  PRO_PRICE_YEARLY,
  type PlanId,
} from '@/lib/plan';

export const STORE_PRODUCTS = {
  plusMonthly: 'owevia_plus_monthly',
  plusYearly: 'owevia_plus_yearly',
  proMonthly: 'owevia_pro_monthly',
  proYearly: 'owevia_pro_yearly',
} as const;

export type StoreProductId = (typeof STORE_PRODUCTS)[keyof typeof STORE_PRODUCTS];

export const STORE_PRODUCT_IDS = Object.values(STORE_PRODUCTS);

export const STORE_PRICES = {
  plusMonthly: PLUS_PRICE_MONTHLY,
  plusYearly: PLUS_PRICE_YEARLY,
  proMonthly: PRO_PRICE_MONTHLY,
  proYearly: PRO_PRICE_YEARLY,
} as const;

export function displayPrice(_productId: StoreProductId, localizedPrice?: string | null) {
  if (localizedPrice?.trim()) return localizedPrice.trim();
  return null;
}

/** Reference prices for copy only — never treat these as live StoreKit prices. */
export function referencePrice(productId: StoreProductId) {
  if (productId === STORE_PRODUCTS.plusMonthly) return STORE_PRICES.plusMonthly;
  if (productId === STORE_PRODUCTS.plusYearly) return STORE_PRICES.plusYearly;
  if (productId === STORE_PRODUCTS.proMonthly) return STORE_PRICES.proMonthly;
  return STORE_PRICES.proYearly;
}

export async function verifySubscriptionOnServer(input: {
  platform: 'ios' | 'android';
  productId: string;
  transactionId?: string;
  purchaseToken?: string;
  receiptData?: string;
  signedTransactionInfo?: string;
}) {
  return invokeFunction<{ verified: boolean; plan: PlanId; expiresAt: string; productId: string }>(
    'verify-subscription',
    input,
  );
}
