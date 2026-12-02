import {
  activeAppleSubscription,
  activeAppleSubscriptionFromJws,
  fallbackExpiry,
  planFromProductId,
  STORE_PRODUCTS,
  verifyAppleReceipt,
  verifyGooglePlaySubscription,
} from '../_shared/billing.ts';
import { corsHeaders, json } from '../_shared/http.ts';
import { sendUserPush } from '../_shared/push.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

const PRODUCT_IDS = Object.values(STORE_PRODUCTS);

type VerifyBody = {
  platform?: 'ios' | 'android';
  productId?: string;
  transactionId?: string;
  purchaseToken?: string;
  receiptData?: string;
  signedTransactionInfo?: string;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as VerifyBody;
    const platform = body.platform ?? 'ios';
    const admin = serviceClient();

    let active: { productId: string; expiresAt: string } | null = null;
    let transactionId = body.transactionId ?? null;

    if (platform === 'android') {
      const purchaseToken = body.purchaseToken ?? body.receiptData;
      if (!purchaseToken) {
        return json({ error: 'Google Play did not return a purchase token. Try Restore purchases.' }, 400);
      }
      const google = await verifyGooglePlaySubscription(purchaseToken, body.productId);
      active = { productId: google.productId, expiresAt: google.expiresAt };
      transactionId = transactionId ?? google.orderId;
    } else if (platform === 'ios') {
      const signedTransactionInfo =
        body.signedTransactionInfo ??
        (body.purchaseToken?.trim().startsWith('eyJ') ? body.purchaseToken : undefined);

      if (body.receiptData) {
        try {
          const apple = await verifyAppleReceipt(body.receiptData);
          active = activeAppleSubscription(apple, PRODUCT_IDS);
          transactionId =
            transactionId ??
            apple.latest_receipt_info?.[0]?.transaction_id ??
            apple.latest_receipt_info?.[0]?.original_transaction_id ??
            null;
        } catch {
          // StoreKit 2 often has no legacy receipt blob; fall back to signed transaction info.
        }
      }

      if (!active && signedTransactionInfo) {
        active = activeAppleSubscriptionFromJws(signedTransactionInfo, PRODUCT_IDS);
      }
    } else {
      return json({ error: 'Unknown store platform.' }, 400);
    }

    if (!active) {
      return json({ error: 'No active OWEVIA subscription was found in this purchase.' }, 400);
    }

    const mapping = planFromProductId(active.productId);
    if (!mapping) {
      return json({ error: 'This store product is not linked to an OWEVIA plan.' }, 400);
    }

    if (transactionId) {
      const { data: existing } = await admin
        .from('user_plans')
        .select('user_id')
        .eq('store_transaction_id', transactionId)
        .maybeSingle();

      if (existing && existing.user_id !== user.id) {
        return json({ error: 'This purchase is already linked to another OWEVIA account.' }, 409);
      }
    }

    const expiresAt = active.expiresAt ?? fallbackExpiry(mapping.interval);

    const { error } = await admin.from('user_plans').upsert(
      {
        user_id: user.id,
        plan: mapping.plan,
        plus_expires_at: expiresAt,
        store_product_id: active.productId,
        store_transaction_id: transactionId,
        store_platform: platform,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );

    if (error) throw new Error(error.message);

    const planLabel = mapping.plan === 'pro' ? 'OWEVIA Pro' : 'OWEVIA Plus';
    await sendUserPush(admin, user.id, 'subscription', { planLabel });

    await admin.from('activity_events').insert({
      user_id: user.id,
      title: `OWEVIA ${mapping.plan === 'pro' ? 'Pro' : 'Plus'} is active through ${new Date(expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`,
    });

    return json({
      verified: true,
      plan: mapping.plan,
      expiresAt,
      productId: active.productId,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Could not verify subscription.' }, 400);
  }
});
