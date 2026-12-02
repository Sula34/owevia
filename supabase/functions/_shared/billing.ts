import type { PlanId } from './plan.ts';

export const STORE_PRODUCTS = {
  plusMonthly: 'owevia_plus_monthly',
  plusYearly: 'owevia_plus_yearly',
  proMonthly: 'owevia_pro_monthly',
  proYearly: 'owevia_pro_yearly',
} as const;

export type StoreProductId = (typeof STORE_PRODUCTS)[keyof typeof STORE_PRODUCTS];

type ProductPlan = {
  plan: PlanId;
  interval: 'monthly' | 'yearly';
};

export const PRODUCT_PLAN_MAP: Record<StoreProductId, ProductPlan> = {
  [STORE_PRODUCTS.plusMonthly]: { plan: 'plus', interval: 'monthly' },
  [STORE_PRODUCTS.plusYearly]: { plan: 'plus', interval: 'yearly' },
  [STORE_PRODUCTS.proMonthly]: { plan: 'pro', interval: 'monthly' },
  [STORE_PRODUCTS.proYearly]: { plan: 'pro', interval: 'yearly' },
};

export function planFromProductId(productId: string): ProductPlan | null {
  return PRODUCT_PLAN_MAP[productId as StoreProductId] ?? null;
}

export function fallbackExpiry(interval: 'monthly' | 'yearly', from = Date.now()) {
  const next = new Date(from);
  if (interval === 'yearly') {
    next.setUTCFullYear(next.getUTCFullYear() + 1);
  } else {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next.toISOString();
}

type AppleVerifyResponse = {
  status: number;
  latest_receipt_info?: Array<Record<string, string>>;
  receipt?: { in_app?: Array<Record<string, string>> };
};

const OWEVIA_BUNDLE_ID = 'com.owevia.app';

type JwsTransactionPayload = {
  productId?: string;
  bundleId?: string;
  expiresDate?: number;
};

function decodeAppleSignedTransaction(jws: string): JwsTransactionPayload | null {
  try {
    const trimmed = jws.trim();
    if (!trimmed || trimmed.startsWith('{') || !trimmed.includes('.')) return null;
    const payloadSegment = trimmed.split('.')[1];
    if (!payloadSegment) return null;
    const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as JwsTransactionPayload;
  } catch {
    return null;
  }
}

export function activeAppleSubscriptionFromJws(
  signedTransactionInfo: string,
  productIds: string[],
): { productId: string; expiresAt: string } | null {
  const payload = decodeAppleSignedTransaction(signedTransactionInfo);
  if (!payload?.productId || !productIds.includes(payload.productId)) return null;
  if (payload.bundleId && payload.bundleId !== OWEVIA_BUNDLE_ID) return null;

  const mapping = planFromProductId(payload.productId);
  if (!mapping) return null;

  const expiresAt = payload.expiresDate
    ? new Date(payload.expiresDate).toISOString()
    : fallbackExpiry(mapping.interval);

  if (payload.expiresDate && payload.expiresDate <= Date.now()) return null;

  return { productId: payload.productId, expiresAt };
}

function isLegacyReceiptData(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('{') || trimmed.startsWith('eyJ')) return false;
  return /^[A-Za-z0-9+/=\r\n]+$/.test(trimmed);
}

export async function verifyAppleReceipt(receiptData: string) {
  if (!isLegacyReceiptData(receiptData)) {
    throw new Error('Apple receipt validation failed (21002).');
  }

  const sharedSecret = Deno.env.get('APPLE_APP_STORE_SHARED_SECRET');
  if (!sharedSecret) {
    throw new Error('APPLE_APP_STORE_SHARED_SECRET is not configured on the server.');
  }

  const payload = {
    'receipt-data': receiptData.trim(),
    password: sharedSecret,
    'exclude-old-transactions': true,
  };

  const production = await fetch('https://buy.itunes.apple.com/verifyReceipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  let json = (await production.json()) as AppleVerifyResponse;

  if (json.status === 21007) {
    const sandbox = await fetch('https://sandbox.itunes.apple.com/verifyReceipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    json = (await sandbox.json()) as AppleVerifyResponse;
  }

  if (json.status !== 0) {
    throw new Error(`Apple receipt validation failed (${json.status}).`);
  }

  return json;
}

export function activeAppleSubscription(
  response: AppleVerifyResponse,
  productIds: string[],
): { productId: string; expiresAt: string } | null {
  const receipts = [
    ...(response.latest_receipt_info ?? []),
    ...(response.receipt?.in_app ?? []),
  ];

  const matches = receipts
    .filter((item) => productIds.includes(item.product_id ?? ''))
    .map((item) => ({
      productId: item.product_id ?? '',
      expiresAt: item.expires_date_ms ? new Date(Number(item.expires_date_ms)).toISOString() : null,
      planRank: item.product_id?.includes('_pro_') ? 2 : 1,
    }))
    .filter((item) => item.expiresAt && Date.parse(item.expiresAt) > Date.now());

  if (!matches.length) return null;

  matches.sort((a, b) => {
    if (b.planRank !== a.planRank) return b.planRank - a.planRank;
    return Date.parse(b.expiresAt!) - Date.parse(a.expiresAt!);
  });

  const best = matches[0];
  return { productId: best.productId, expiresAt: best.expiresAt! };
}

type GoogleServiceAccount = {
  client_email: string;
  private_key: string;
};

type PlaySubscriptionV2 = {
  latestOrderId?: string;
  subscriptionState?: string;
  lineItems?: Array<{
    productId?: string;
    expiryTime?: string;
  }>;
};

const PLAY_PACKAGE = 'com.owevia.app';
const PLAY_ACTIVE_STATES = new Set([
  'SUBSCRIPTION_STATE_ACTIVE',
  'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
  'SUBSCRIPTION_STATE_CANCELED',
]);

function base64UrlEncode(bytes: Uint8Array | string) {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  let binary = '';
  for (const byte of data) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function googlePlayAccessToken() {
  const raw = Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON');
  if (!raw) {
    throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is not configured on the server.');
  }

  let account: GoogleServiceAccount;
  try {
    account = JSON.parse(raw) as GoogleServiceAccount;
  } catch {
    throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is not valid JSON.');
  }

  if (!account.client_email || !account.private_key) {
    throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is missing client_email or private_key.');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  );
  const unsigned = `${header}.${claim}`;
  const pem = account.private_key.replace(/\\n/g, '\n');
  const pkcs8 = pem
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s/g, '');
  const keyBytes = Uint8Array.from(atob(pkcs8), (char) => char.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    keyBytes,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(unsigned));
  const assertion = `${unsigned}.${base64UrlEncode(new Uint8Array(signature))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error || 'Could not authenticate with Google Play.');
  }
  return tokenJson.access_token;
}

export async function verifyGooglePlaySubscription(
  purchaseToken: string,
  expectedProductId?: string,
): Promise<{ productId: string; expiresAt: string; orderId: string | null }> {
  const token = purchaseToken.trim();
  if (!token) throw new Error('Google Play did not return a purchase token.');

  const accessToken = await googlePlayAccessToken();
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PLAY_PACKAGE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  const body = (await res.json()) as PlaySubscriptionV2 & { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(body.error?.message || 'Google Play could not verify this subscription.');
  }

  const state = body.subscriptionState ?? '';
  const line = body.lineItems?.find((item) => item.productId && planFromProductId(item.productId)) ?? body.lineItems?.[0];
  const productId = expectedProductId && planFromProductId(expectedProductId) ? expectedProductId : line?.productId;
  if (!productId || !planFromProductId(productId)) {
    throw new Error('This Google Play product is not linked to an OWEVIA plan.');
  }

  const mapping = planFromProductId(productId)!;
  const expiresAt = line?.expiryTime ? new Date(line.expiryTime).toISOString() : fallbackExpiry(mapping.interval);
  const stillEntitled = Date.parse(expiresAt) > Date.now();
  if (!PLAY_ACTIVE_STATES.has(state) && !stillEntitled) {
    throw new Error('No active OWEVIA subscription was found in this Google Play purchase.');
  }
  if (!stillEntitled) {
    throw new Error('This Google Play subscription has expired.');
  }

  return { productId, expiresAt, orderId: body.latestOrderId ?? null };
}
