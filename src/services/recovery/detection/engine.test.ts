import { detectOpportunities, extractFromMessage, validateExtractedAgainstSource } from './engine';

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const base = {
  id: 'p1',
  messageId: 'm1',
  sentAt: '2026-08-01T12:00:00.000Z',
  fromAddress: 'Store <orders@shop.example>',
  subject: 'Your order',
};

const extracted = extractFromMessage({
  fromAddress: base.fromAddress,
  subject: 'Order confirmation #ABC1234',
  snippet: 'Thanks for your purchase of $20.00 on August 1, 2026',
  bodyText: 'Order confirmation #ABC1234 Thanks for your purchase of $20.00 on August 1, 2026',
  sentAt: base.sentAt,
});

assertEqual(extracted.category, 'order', 'order category');
assertEqual(extracted.purchaseAmount, 20, 'order amount');
assertEqual(extracted.orderReference, 'ABC1234', 'order reference');

const rejected = validateExtractedAgainstSource(
  { ...extracted, purchaseAmount: 99.99 },
  'Thanks for your purchase of $20.00',
);
assertEqual(rejected.purchaseAmount, null, 'rejected hallucinated amount');

const found = detectOpportunities(
  [
    {
      ...extracted,
      ...base,
      id: 'p1',
      messageId: 'm1',
    },
  ],
  new Date('2026-08-10T12:00:00.000Z'),
);
assertEqual(found.some((item) => item.kind === 'return_window'), true, 'return window');

const credit = extractFromMessage({
  fromAddress: 'Rewards <hello@store.example>',
  subject: 'Your gift card',
  snippet: 'Store credit remaining $15.00',
  bodyText: 'Your gift card store credit remaining $15.00',
  sentAt: '2026-08-02T12:00:00.000Z',
});
assertEqual(credit.category, 'credit', 'credit category');
assertEqual(credit.purchaseAmount, 15, 'credit amount');

const unknown = extractFromMessage({
  fromAddress: 'News <hello@newsletter.example>',
  subject: 'This week in tech',
  snippet: 'Read our latest stories',
  bodyText: 'Read our latest stories',
  sentAt: '2026-08-02T12:00:00.000Z',
});
assertEqual(unknown.category, 'unknown', 'irrelevant mail');
assertEqual(unknown.purchaseAmount, null, 'no invented amount');

const duplicates = detectOpportunities(
  [
    {
      ...extracted,
      id: 'p2',
      messageId: 'm2',
      sentAt: '2026-08-01T12:00:00.000Z',
      fromAddress: 'Store <orders@shop.example>',
      subject: 'Your order',
    },
    {
      ...extracted,
      id: 'p3',
      messageId: 'm3',
      sentAt: '2026-08-02T12:00:00.000Z',
      fromAddress: 'Store <orders@shop.example>',
      subject: 'Your order',
      purchaseDate: '2026-08-02',
    },
  ],
  new Date('2026-08-10T12:00:00.000Z'),
);
assertEqual(duplicates.some((item) => item.kind === 'duplicate_charge'), true, 'duplicate charge');

console.log('engine tests passed');
