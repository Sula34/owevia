export type MessageCategory = 'order' | 'refund' | 'subscription' | 'credit' | 'warranty' | 'unknown';

export type ExtractedRecord = {
  merchantName: string | null;
  merchantDomain: string | null;
  orderReference: string | null;
  productName: string | null;
  purchaseAmount: number | null;
  purchaseDate: string | null;
  category: MessageCategory;
  confidence: 'high' | 'medium' | 'low' | 'unable';
  extractionSource: 'rules' | 'ai';
};

export type DetectedOpportunity = {
  kind:
    | 'return_window'
    | 'refund_status'
    | 'subscription_price_change'
    | 'unused_credit'
    | 'warranty'
    | 'duplicate_charge';
  fingerprint: string;
  merchantName: string;
  merchantDomain: string | null;
  title: string;
  explanation: string;
  whyItMatters: string;
  potentialAmount: number | null;
  evidence: {
    purchaseDate: string | null;
    merchantName: string;
    orderReference: string | null;
    purchaseAmount: number | null;
    currentAmount: number | null;
    productName: string | null;
    source: string;
    sourceMessageIds: string[];
  };
  sourcePurchaseIds: string[];
};

type PurchaseInput = ExtractedRecord & {
  id: string;
  messageId: string;
  sentAt: string | null;
  fromAddress: string | null;
  subject: string | null;
};

const AMOUNT_RE = /\$\s?(\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/g;
const ORDER_RE = /\b(?:order|confirmation|invoice|receipt|ref(?:erence)?)\s*(?:number|no\.?|id)?\s*[:#]\s*([A-Z0-9][A-Z0-9-]{4,})/i;
const ISO_DATE_RE = /\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/;
const US_DATE_RE = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(20\d{2})\b/i;

const REFUND_WORDS = /\b(refund|refunded|reimbursed|returned to your|credit has been issued)\b/i;
const SUB_WORDS = /\b(subscription|membership|renews|recurring|billed monthly|your plan)\b/i;
const ORDER_WORDS = /\b(order confirmation|thanks for your (order|purchase)|receipt|invoice|shipped|purchased)\b/i;
const CREDIT_WORDS = /\b(gift card|store credit|travel credit|promo credit|account credit|rewards balance)\b/i;
const WARRANTY_WORDS = /\b(warranty|extended protection|coverage period|guarantee remains)\b/i;

function uniqueAmounts(text: string) {
  const found = new Set<number>();
  for (const match of text.matchAll(AMOUNT_RE)) {
    const value = Number(match[1].replace(/,/g, ''));
    if (Number.isFinite(value)) found.add(value);
  }
  return [...found];
}

function parseDate(text: string): string | null {
  const iso = text.match(ISO_DATE_RE);
  if (iso) {
    const date = new Date(`${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}T12:00:00Z`);
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  const named = text.match(US_DATE_RE);
  if (named) {
    const date = new Date(`${named[1]} ${named[2]}, ${named[3]}`);
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return null;
}

function merchantFromSender(fromAddress: string | null) {
  if (!fromAddress) return { name: null as string | null, domain: null as string | null };
  const domainMatch = fromAddress.match(/@([a-z0-9.-]+\.[a-z]{2,})/i);
  const domain = domainMatch ? domainMatch[1].toLowerCase().replace(/^mail\./, '').replace(/^email\./, '') : null;
  const nameMatch = fromAddress.match(/^"?([^"<@]+)"?\s*</);
  const rawName = nameMatch ? nameMatch[1].trim() : domain ? domain.split('.')[0] : null;
  const name = rawName ? rawName.replace(/\b(noreply|no-reply|donotreply)\b/gi, '').trim() : null;
  return {
    name: name && name.length > 1 ? titleCase(name) : domain ? titleCase(domain.split('.')[0]) : null,
    domain,
  };
}

function titleCase(value: string) {
  return value
    .replace(/[._-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function classify(text: string): MessageCategory {
  if (CREDIT_WORDS.test(text)) return 'credit';
  if (WARRANTY_WORDS.test(text)) return 'warranty';
  if (REFUND_WORDS.test(text)) return 'refund';
  if (SUB_WORDS.test(text)) return 'subscription';
  if (ORDER_WORDS.test(text)) return 'order';
  return 'unknown';
}

export function extractFromMessage(input: {
  fromAddress: string | null;
  subject: string | null;
  snippet: string | null;
  bodyText: string | null;
  sentAt: string | null;
}): ExtractedRecord {
  const text = [input.subject, input.snippet, input.bodyText].filter(Boolean).join('\n');
  const sender = merchantFromSender(input.fromAddress);
  const amounts = uniqueAmounts(text);
  const purchaseAmount = amounts.length === 1 ? amounts[0] : null;
  const order = text.match(ORDER_RE)?.[1] ?? null;
  const parsedDate = parseDate(text) ?? (input.sentAt ? input.sentAt.slice(0, 10) : null);
  const category = classify(text);
  const hasCore = Boolean(sender.name && (purchaseAmount != null || order || parsedDate));
  const confidence: ExtractedRecord['confidence'] =
    sender.name && purchaseAmount != null && parsedDate ? 'high' : hasCore ? 'medium' : 'unable';

  return {
    merchantName: sender.name,
    merchantDomain: sender.domain,
    orderReference: order,
    productName: input.subject?.trim() || null,
    purchaseAmount,
    purchaseDate: parsedDate,
    category,
    confidence,
    extractionSource: 'rules',
  };
}

export function validateExtractedAgainstSource(extracted: ExtractedRecord, sourceText: string): ExtractedRecord {
  const next = { ...extracted };
  if (next.purchaseAmount != null) {
    const allowed = uniqueAmounts(sourceText);
    if (!allowed.includes(next.purchaseAmount)) {
      next.purchaseAmount = null;
    }
  }
  if (next.merchantName && !sourceText.toLowerCase().includes(next.merchantName.toLowerCase().slice(0, 6))) {
    // Sender-derived merchants are allowed even if the body uses a brand short name.
  }
  if (next.orderReference && !sourceText.toUpperCase().includes(next.orderReference.toUpperCase())) {
    next.orderReference = null;
  }
  if (next.purchaseAmount == null && next.orderReference == null && next.merchantName == null) {
    next.confidence = 'unable';
  }
  return next;
}

function daysBetween(isoDate: string, now: Date) {
  const date = new Date(`${isoDate}T12:00:00Z`);
  return Math.floor((now.getTime() - date.getTime()) / 86_400_000);
}

function fingerprint(parts: Array<string | null | undefined>) {
  return parts
    .map((part) => (part ?? 'unknown').toLowerCase().replace(/\s+/g, ' ').trim())
    .join(':');
}

export function detectOpportunities(purchases: PurchaseInput[], now = new Date()): DetectedOpportunity[] {
  const results: DetectedOpportunity[] = [];
  const sourceLabel = 'Authorized mailbox';

  for (const purchase of purchases) {
    if (purchase.category !== 'order' || !purchase.merchantName || !purchase.purchaseDate) continue;
    const age = daysBetween(purchase.purchaseDate, now);
    if (age < 0 || age > 30) continue;
    const refunded = purchases.some(
      (other) =>
        other.category === 'refund' &&
        ((purchase.orderReference && other.orderReference === purchase.orderReference) ||
          (other.merchantName === purchase.merchantName && other.purchaseAmount === purchase.purchaseAmount)),
    );
    if (refunded) continue;

    results.push({
      kind: 'return_window',
      fingerprint: fingerprint(['return_window', purchase.merchantName, purchase.orderReference, purchase.purchaseDate]),
      merchantName: purchase.merchantName,
      merchantDomain: purchase.merchantDomain,
      title: 'Return window',
      explanation: `A purchase from ${purchase.merchantName} appears to fall within a common 30-day return period. This is not a confirmed refund.`,
      whyItMatters:
        'Many merchants allow returns for a limited time. OWEVIA has not verified this merchant’s actual return policy.',
      potentialAmount: purchase.purchaseAmount,
      evidence: {
        purchaseDate: purchase.purchaseDate,
        merchantName: purchase.merchantName,
        orderReference: purchase.orderReference,
        purchaseAmount: purchase.purchaseAmount,
        currentAmount: null,
        productName: purchase.productName,
        source: sourceLabel,
        sourceMessageIds: [purchase.messageId],
      },
      sourcePurchaseIds: [purchase.id],
    });
  }

  for (const purchase of purchases) {
    if (purchase.category !== 'refund' || !purchase.merchantName) continue;
    results.push({
      kind: 'refund_status',
      fingerprint: fingerprint(['refund_status', purchase.merchantName, purchase.orderReference, purchase.purchaseDate]),
      merchantName: purchase.merchantName,
      merchantDomain: purchase.merchantDomain,
      title: 'Refund status',
      explanation: `A message from ${purchase.merchantName} appears to describe a refund. Status and timing still depend on the merchant.`,
      whyItMatters: 'Refund emails can be worth tracking, but they are not a guarantee that money has arrived.',
      potentialAmount: purchase.purchaseAmount,
      evidence: {
        purchaseDate: purchase.purchaseDate,
        merchantName: purchase.merchantName,
        orderReference: purchase.orderReference,
        purchaseAmount: purchase.purchaseAmount,
        currentAmount: null,
        productName: purchase.productName,
        source: sourceLabel,
        sourceMessageIds: [purchase.messageId],
      },
      sourcePurchaseIds: [purchase.id],
    });
  }

  const subscriptions = new Map<string, PurchaseInput[]>();
  for (const purchase of purchases) {
    if (purchase.category !== 'subscription' || !purchase.merchantName || purchase.purchaseAmount == null) continue;
    const key = purchase.merchantName.toLowerCase();
    const list = subscriptions.get(key) ?? [];
    list.push(purchase);
    subscriptions.set(key, list);
  }

  for (const [, list] of subscriptions) {
    const sorted = [...list].sort((a, b) => (a.purchaseDate ?? '').localeCompare(b.purchaseDate ?? ''));
    if (sorted.length < 2) continue;
    const previous = sorted[sorted.length - 2];
    const latest = sorted[sorted.length - 1];
    if (previous.purchaseAmount == null || latest.purchaseAmount == null) continue;
    if (latest.purchaseAmount <= previous.purchaseAmount) continue;
    const delta = Number((latest.purchaseAmount - previous.purchaseAmount).toFixed(2));

    results.push({
      kind: 'subscription_price_change',
      fingerprint: fingerprint(['subscription_price_change', latest.merchantName, latest.purchaseDate]),
      merchantName: latest.merchantName ?? 'Unknown merchant',
      merchantDomain: latest.merchantDomain,
      title: 'Subscription price change',
      explanation: `Two ${latest.merchantName} subscription charges were found with different amounts. This may be a plan change or a rate increase.`,
      whyItMatters: 'A higher recurring charge is a possible opportunity to review the plan. It is not automatically refundable.',
      potentialAmount: delta,
      evidence: {
        purchaseDate: latest.purchaseDate,
        merchantName: latest.merchantName ?? 'Unknown merchant',
        orderReference: latest.orderReference,
        purchaseAmount: previous.purchaseAmount,
        currentAmount: latest.purchaseAmount,
        productName: latest.productName,
        source: sourceLabel,
        sourceMessageIds: [previous.messageId, latest.messageId],
      },
      sourcePurchaseIds: [previous.id, latest.id],
    });
  }

  for (const purchase of purchases) {
    if (purchase.category !== 'credit' || !purchase.merchantName || purchase.purchaseAmount == null) continue;
    results.push({
      kind: 'unused_credit',
      fingerprint: fingerprint(['unused_credit', purchase.merchantName, purchase.orderReference, purchase.purchaseDate]),
      merchantName: purchase.merchantName,
      merchantDomain: purchase.merchantDomain,
      title: 'Unused credit',
      explanation: `A message from ${purchase.merchantName} mentions gift card, store credit, travel credit, or a rewards balance, and includes this amount.`,
      whyItMatters: 'Unused balances expire. This is not a confirmed remaining balance until you check the merchant.',
      potentialAmount: purchase.purchaseAmount,
      evidence: {
        purchaseDate: purchase.purchaseDate,
        merchantName: purchase.merchantName,
        orderReference: purchase.orderReference,
        purchaseAmount: purchase.purchaseAmount,
        currentAmount: null,
        productName: purchase.productName,
        source: sourceLabel,
        sourceMessageIds: [purchase.messageId],
      },
      sourcePurchaseIds: [purchase.id],
    });
  }

  for (const purchase of purchases) {
    if (purchase.category !== 'warranty' || !purchase.merchantName) continue;
    results.push({
      kind: 'warranty',
      fingerprint: fingerprint(['warranty', purchase.merchantName, purchase.orderReference, purchase.purchaseDate]),
      merchantName: purchase.merchantName,
      merchantDomain: purchase.merchantDomain,
      title: 'Warranty',
      explanation: `A message from ${purchase.merchantName} mentions warranty or coverage. OWEVIA has not confirmed that a claim is available.`,
      whyItMatters: 'Warranty language is worth reviewing. It is not a guarantee of repair or replacement.',
      potentialAmount: purchase.purchaseAmount,
      evidence: {
        purchaseDate: purchase.purchaseDate,
        merchantName: purchase.merchantName,
        orderReference: purchase.orderReference,
        purchaseAmount: purchase.purchaseAmount,
        currentAmount: null,
        productName: purchase.productName,
        source: sourceLabel,
        sourceMessageIds: [purchase.messageId],
      },
      sourcePurchaseIds: [purchase.id],
    });
  }

  const orders = purchases.filter(
    (item) => item.category === 'order' && item.merchantName && item.purchaseAmount != null && item.purchaseDate,
  );
  for (let i = 0; i < orders.length; i += 1) {
    for (let j = i + 1; j < orders.length; j += 1) {
      const a = orders[i];
      const b = orders[j];
      if (a.merchantName?.toLowerCase() !== b.merchantName?.toLowerCase()) continue;
      if (a.purchaseAmount !== b.purchaseAmount) continue;
      if (a.messageId === b.messageId) continue;
      const gap = Math.abs(daysBetween(a.purchaseDate ?? '', now) - daysBetween(b.purchaseDate ?? '', now));
      if (gap > 3) continue;
      results.push({
        kind: 'duplicate_charge',
        fingerprint: fingerprint(['duplicate_charge', a.merchantName, String(a.purchaseAmount), a.purchaseDate, b.purchaseDate]),
        merchantName: a.merchantName ?? 'Unknown merchant',
        merchantDomain: a.merchantDomain,
        title: 'Possible duplicate charge',
        explanation: `Two ${a.merchantName} order messages show the same amount within three days. Confirm this is not a retry, tax line, or separate item before contacting the merchant.`,
        whyItMatters: 'True duplicates are uncommon. This flag only appears when merchant and amount match closely.',
        potentialAmount: a.purchaseAmount,
        evidence: {
          purchaseDate: a.purchaseDate,
          merchantName: a.merchantName ?? 'Unknown merchant',
          orderReference: a.orderReference ?? b.orderReference,
          purchaseAmount: a.purchaseAmount,
          currentAmount: b.purchaseAmount,
          productName: a.productName,
          source: sourceLabel,
          sourceMessageIds: [a.messageId, b.messageId],
        },
        sourcePurchaseIds: [a.id, b.id],
      });
    }
  }

  return results;
}

export function draftRequestFromEvidence(input: {
  merchantName: string;
  productName: string | null;
  purchaseDate: string | null;
  orderReference: string | null;
  purchaseAmount: number | null;
  currentAmount: number | null;
}) {
  const product = input.productName ?? 'an item';
  const date = input.purchaseDate ?? 'a date I could not confirm from the message';
  const order = input.orderReference ? ` (order ${input.orderReference})` : '';
  const amount = input.purchaseAmount != null ? ` for $${input.purchaseAmount.toFixed(2)}` : '';
  const current =
    input.currentAmount != null ? ` I noticed a later related charge of $${input.currentAmount.toFixed(2)}.` : '';
  return `Hello, I purchased ${product} on ${date}${order}${amount}.${current} Could you please confirm whether I qualify for a return, refund, or price adjustment under your current policy? Thank you.`;
}

export function amountsInText(text: string) {
  return uniqueAmounts(text);
}
