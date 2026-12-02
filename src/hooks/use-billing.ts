import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getReceiptDataIOS, requestReceiptRefreshIOS, useIAP } from 'expo-iap';

import {
  STORE_PRODUCT_IDS,
  STORE_PRODUCTS,
  type StoreProductId,
  verifySubscriptionOnServer,
} from '@/lib/billing';

type BillingState = {
  ready: boolean;
  loadingProducts: boolean;
  purchasing: boolean;
  purchasingProductId: StoreProductId | null;
  restoring: boolean;
  error: string | null;
  loadedProductIds: string[];
  productAvailable: (productId: StoreProductId) => boolean;
  localizedPrice: (productId: StoreProductId) => string | undefined;
  purchasePlan: (productId: StoreProductId) => Promise<void>;
  restorePurchases: () => Promise<void>;
  refreshProducts: () => Promise<void>;
};

type PendingPurchase = {
  productId: StoreProductId;
  resolve: () => void;
  reject: (error: Error) => void;
};

function formatPurchaseError(error: unknown) {
  if (error && typeof error === 'object') {
    const record = error as { message?: string; code?: string };
    const code = record.code ? `[${record.code}] ` : '';
    const message = record.message || 'Purchase failed.';
    return `${code}${message}`;
  }
  return error instanceof Error ? error.message : 'Purchase failed.';
}

function readIosTransactionId(purchase: {
  id: string;
  productId: string;
  purchaseToken?: string | null;
}) {
  const iosPurchase = purchase as { transactionId?: string };
  return iosPurchase.transactionId ?? purchase.id;
}

function readSignedTransactionInfo(purchase: { purchaseToken?: string | null }) {
  const token = purchase.purchaseToken?.trim();
  if (!token?.startsWith('eyJ')) return undefined;
  return token;
}

async function resolveIosVerificationPayload(purchase: {
  id: string;
  productId: string;
  purchaseToken?: string | null;
}) {
  let receiptData: string | undefined;

  try {
    const refreshed = (await requestReceiptRefreshIOS()).trim();
    if (refreshed) receiptData = refreshed;
  } catch {
    // Fall back to the on-disk receipt below.
  }

  if (!receiptData) {
    const existing = (await getReceiptDataIOS())?.trim();
    if (existing) receiptData = existing;
  }

  return {
    receiptData,
    signedTransactionInfo: readSignedTransactionInfo(purchase),
    transactionId: readIosTransactionId(purchase),
  };
}

function sandboxHint(code?: string) {
  if (code === 'item-unavailable' || code === 'sku-not-found' || code === 'product-not-found') {
    return ' This subscription is not available from the store on this device yet. Try Refresh, or try again later.';
  }
  if (code === 'not-prepared' || code === 'service-error' || code === 'network-error') {
    return ' Check your connection and App Store account, then try again.';
  }
  return '';
}

const PURCHASE_TIMEOUT_MS = 120_000;

function androidOfferToken(subscriptions: unknown[] | undefined, productId: string) {
  const sub = subscriptions?.find((item) => (item as { id?: string }).id === productId) as
    | {
        subscriptionOfferDetailsAndroid?: Array<{ offerToken?: string }>;
        subscriptionOffers?: Array<{ offerTokenAndroid?: string; offerToken?: string }>;
      }
    | undefined;
  const androidDetails = sub?.subscriptionOfferDetailsAndroid?.[0]?.offerToken;
  if (androidDetails) return androidDetails;
  const offer = sub?.subscriptionOffers?.find((item) => item.offerTokenAndroid || item.offerToken);
  return offer?.offerTokenAndroid ?? offer?.offerToken;
}

export function useBilling(onEntitlementUpdated?: () => Promise<void> | void): BillingState {
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [purchasingProductId, setPurchasingProductId] = useState<StoreProductId | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entitlementRef = useRef(onEntitlementUpdated);
  const pendingPurchaseRef = useRef<PendingPurchase | null>(null);
  const purchaseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    entitlementRef.current = onEntitlementUpdated;
  }, [onEntitlementUpdated]);

  const clearPurchaseTimeout = useCallback(() => {
    if (purchaseTimeoutRef.current) {
      clearTimeout(purchaseTimeoutRef.current);
      purchaseTimeoutRef.current = null;
    }
  }, []);

  const settlePendingPurchase = useCallback(
    (error: Error | null) => {
      clearPurchaseTimeout();
      const pending = pendingPurchaseRef.current;
      if (!pending) return;
      pendingPurchaseRef.current = null;
      setPurchasingProductId(null);
      if (error) pending.reject(error);
      else pending.resolve();
    },
    [clearPurchaseTimeout],
  );

  const {
    connected,
    products,
    subscriptions,
    availablePurchases,
    fetchProducts,
    requestPurchase,
    finishTransaction,
    getAvailablePurchases,
  } = useIAP({
    onPurchaseSuccess: async (purchase) => {
      try {
        let receiptData: string | undefined;
        let signedTransactionInfo: string | undefined;
        let transactionId = purchase.id;

        if (Platform.OS === 'ios') {
          const iosPayload = await resolveIosVerificationPayload(purchase);
          receiptData = iosPayload.receiptData;
          signedTransactionInfo = iosPayload.signedTransactionInfo;
          transactionId = iosPayload.transactionId;
        } else {
          receiptData = purchase.purchaseToken ?? undefined;
        }

        if (!receiptData && !signedTransactionInfo) {
          throw new Error(
            Platform.OS === 'android'
              ? 'Google Play did not return purchase verification data. Try Restore purchases.'
              : 'Apple did not return purchase verification data. Try Restore purchases.',
          );
        }

        await verifySubscriptionOnServer({
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          productId: purchase.productId,
          transactionId,
          purchaseToken: purchase.purchaseToken ?? undefined,
          receiptData,
          signedTransactionInfo,
        });

        await finishTransaction({ purchase, isConsumable: false });
        await entitlementRef.current?.();
        settlePendingPurchase(null);
      } catch (purchaseError) {
        const message =
          purchaseError instanceof Error ? purchaseError.message : 'Purchase verification failed.';
        setError(message);
        settlePendingPurchase(purchaseError instanceof Error ? purchaseError : new Error(message));
      } finally {
        setPurchasing(false);
      }
    },
    onPurchaseError: (purchaseError) => {
      setPurchasing(false);

      if (purchaseError.code === 'user-cancelled') {
        settlePendingPurchase(Object.assign(new Error('Purchase cancelled.'), { code: 'user-cancelled' }));
        return;
      }

      const message =
        formatPurchaseError(purchaseError) + sandboxHint(purchaseError.code);
      setError(message);
      settlePendingPurchase(new Error(message));
    },
  });

  const loadProducts = useCallback(async () => {
    if (!connected) return;
    setLoadingProducts(true);
    setError(null);
    try {
      await fetchProducts({ skus: STORE_PRODUCT_IDS, type: 'subs' });
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Could not load store products.');
    } finally {
      setLoadingProducts(false);
    }
  }, [connected, fetchProducts]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const catalog = useMemo(() => [...(subscriptions ?? []), ...(products ?? [])], [products, subscriptions]);

  const loadedProductIds = useMemo(() => catalog.map((item) => item.id), [catalog]);

  const priceById = useMemo(() => {
    const map = new Map<string, string>();
    for (const product of catalog) {
      const localized =
        (product as { displayPrice?: string }).displayPrice ??
        (product as { localizedPrice?: string }).localizedPrice;
      if (localized) map.set(product.id, localized);
    }
    return map;
  }, [catalog]);

  const localizedPrice = useCallback(
    (productId: StoreProductId) => priceById.get(productId),
    [priceById],
  );

  const productAvailable = useCallback(
    (productId: StoreProductId) => loadedProductIds.includes(productId),
    [loadedProductIds],
  );

  const verifyAvailablePurchases = useCallback(async () => {
    if (Platform.OS === 'ios') {
      let receiptData: string | undefined;
      try {
        const refreshed = (await requestReceiptRefreshIOS()).trim();
        if (refreshed) receiptData = refreshed;
      } catch {
        const existing = (await getReceiptDataIOS())?.trim();
        if (existing) receiptData = existing;
      }

      if (receiptData) {
        await verifySubscriptionOnServer({
          platform: 'ios',
          productId: STORE_PRODUCTS.plusMonthly,
          receiptData,
        });
        await entitlementRef.current?.();
        return;
      }
    }

    const purchases = availablePurchases.length
      ? availablePurchases
      : (await getAvailablePurchases()) ?? [];
    let verified = false;

    for (const purchase of purchases) {
      const receiptData =
        purchase.purchaseToken ??
        (purchase as { transactionReceipt?: string }).transactionReceipt ??
        undefined;
      if (!receiptData) continue;

      try {
        await verifySubscriptionOnServer({
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          productId: purchase.productId,
          transactionId: (purchase as { transactionId?: string }).transactionId ?? purchase.id,
          purchaseToken: purchase.purchaseToken ?? undefined,
          receiptData,
        });
        verified = true;
      } catch {
        // Try the next purchase record.
      }
    }

    if (!verified) {
      throw new Error('No active OWEVIA subscription was found to restore.');
    }

    await entitlementRef.current?.();
  }, [availablePurchases, getAvailablePurchases]);

  const purchasePlan = useCallback(
    async (productId: StoreProductId) => {
      if (Platform.OS === 'web') {
        throw new Error('Subscriptions are only available in the iOS and Android apps.');
      }
      if (!connected) {
        throw new Error(
          Platform.OS === 'android'
            ? 'Google Play Billing is not connected yet. Try again in a moment.'
            : 'The App Store is not connected yet. Try again in a moment.',
        );
      }
      if (!loadedProductIds.includes(productId)) {
        throw new Error(
          Platform.OS === 'android'
            ? 'This subscription is not available from Google Play on this device yet. Tap Refresh and try again.'
            : 'This subscription is not available from the App Store on this device yet. Tap Refresh and try again.',
        );
      }
      if (pendingPurchaseRef.current) {
        throw new Error('A purchase is already in progress.');
      }
      const googleOffer = androidOfferToken(subscriptions, productId);
      if (Platform.OS === 'android' && !googleOffer) {
        throw new Error(
          'Google Play has no offer for this subscription yet. Finish the Play Console products, then tap Refresh.',
        );
      }

      setError(null);
      setPurchasing(true);
      setPurchasingProductId(productId);

      try {
        await new Promise<void>((resolve, reject) => {
          pendingPurchaseRef.current = { productId, resolve, reject };
          clearPurchaseTimeout();
          purchaseTimeoutRef.current = setTimeout(() => {
            if (!pendingPurchaseRef.current) return;
            pendingPurchaseRef.current = null;
            setPurchasing(false);
            setPurchasingProductId(null);
            reject(new Error('The store did not finish this purchase in time. Try again.'));
          }, PURCHASE_TIMEOUT_MS);

          void requestPurchase({
            request: {
              apple: { sku: productId },
              google: {
                skus: [productId],
                ...(googleOffer
                  ? { subscriptionOffers: [{ sku: productId, offerToken: googleOffer }] }
                  : {}),
              },
            },
            type: 'subs',
          }).catch((requestError) => {
            clearPurchaseTimeout();
            pendingPurchaseRef.current = null;
            setPurchasing(false);
            setPurchasingProductId(null);
            const message =
              formatPurchaseError(requestError) +
              sandboxHint(
                requestError && typeof requestError === 'object'
                  ? (requestError as { code?: string }).code
                  : undefined,
              );
            reject(new Error(message));
          });
        });
      } catch (purchaseError) {
        setPurchasing(false);
        setPurchasingProductId(null);
        const message =
          purchaseError instanceof Error ? purchaseError.message : 'Could not start purchase.';
        setError(message);
        throw purchaseError instanceof Error ? purchaseError : new Error(message);
      }
    },
    [clearPurchaseTimeout, connected, loadedProductIds, requestPurchase, subscriptions],
  );

  const restorePurchases = useCallback(async () => {
    setError(null);
    setRestoring(true);
    try {
      await verifyAvailablePurchases();
    } finally {
      setRestoring(false);
    }
  }, [verifyAvailablePurchases]);

  return {
    ready: connected,
    loadingProducts,
    purchasing,
    purchasingProductId,
    restoring,
    error,
    loadedProductIds,
    productAvailable,
    localizedPrice,
    purchasePlan,
    restorePurchases,
    refreshProducts: loadProducts,
  };
}

export { STORE_PRODUCTS };
