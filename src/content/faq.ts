import { LEGAL_CONTACT } from '@/content/legal-contact';

export type FaqItem = {
  question: string;
  answer: string;
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is OWEVIA?',
    answer:
      'OWEVIA is an AI-powered app that helps you identify potential money-recovery opportunities — such as refunds, price drops, duplicate charges, unused credits, and subscription issues — based on information you authorize OWEVIA to access.',
  },
  {
    question: 'How does OWEVIA find potential recovery opportunities?',
    answer:
      'When you connect Gmail, Outlook/Hotmail, or Yahoo Mail and run Find My Money, OWEVIA scans authorized purchase-related messages on the server, extracts relevant purchase details, and analyzes them for supported recovery patterns. Results appear as opportunities you can review in the app.',
  },
  {
    question: 'Why does OWEVIA need Gmail?',
    answer:
      'Many receipts, order confirmations, refund notices, subscription renewals, and warranty emails arrive in Gmail. Read-only Gmail access lets OWEVIA analyze those messages to identify potential recovery opportunities you might otherwise miss.',
  },
  {
    question: 'Does OWEVIA need my Gmail password?',
    answer:
      'No. OWEVIA never asks for your Gmail password. Gmail is connected through Google OAuth with read-only access (gmail.readonly).',
  },
  {
    question: 'Google says it has not verified this app. Is that a scam?',
    answer:
      'No. OWEVIA uses Google sign-in and read-only Gmail access. Until Google finishes OAuth verification for the gmail.readonly scope, Google shows “Google hasn’t verified this app.” That screen is from accounts.google.com, not OWEVIA. If you trust OWEVIA, tap Advanced, then tap Go to cjyvdfrpbvqelfdimwui.supabase.co (unsafe), then allow mail read access. Do not tap Back to safety — that cancels the connection. Outlook, Hotmail, and Yahoo Mail connect through their own sign-in screens.',
  },
  {
    question: 'Can I connect Yahoo, Hotmail, or Outlook?',
    answer:
      'You can connect Gmail (Google OAuth) or Outlook/Hotmail (Microsoft Graph Mail.Read). Yahoo sign-in is available, but Yahoo must separately approve mail-r before OWEVIA can read Yahoo Mail. Until that approval, use Outlook, Hotmail, or Gmail to find refunds. OWEVIA never asks for your mail password.',
  },
  {
    question: 'What can OWEVIA access?',
    answer:
      'With your authorization, OWEVIA can read relevant Gmail messages for scanning. OWEVIA stores message metadata, subject, snippet, and up to about 4,000 characters of body text per relevant message, plus parsed purchase and recovery data derived from those messages. OWEVIA cannot send, delete, or modify your email.',
  },
  {
    question: 'Can OWEVIA automatically request a refund?',
    answer:
      'No. OWEVIA does not automatically submit recovery requests, disputes, or cancellations on your behalf. OWEVIA may help you understand an opportunity, organize documentation, and draft suggested communications for you to review and send.',
  },
  {
    question: 'Does OWEVIA guarantee that I will get money back?',
    answer:
      'No. OWEVIA identifies potential opportunities and estimated amounts. Merchants, banks, and other third parties make the final decision. Amounts shown as "Money Found" or similar are potential values, not guaranteed recoveries.',
  },
  {
    question: 'What happens if OWEVIA finds nothing?',
    answer:
      'An empty Home screen means OWEVIA did not identify an evidenced opportunity from the mail scanned — not necessarily that your scan failed. You can connect Gmail, run another scan when your plan allows, and review Activity for scan status.',
  },
  {
    question: 'How does Ask OWEVIA work?',
    answer:
      'Ask OWEVIA answers questions about your stored OWEVIA recovery records. When AI processing is enabled on the server, your question and a summary of your stored opportunities may be sent to OpenAI. If AI is unavailable, OWEVIA answers from your stored records only.',
  },
  {
    question: 'Does Ask OWEVIA see my entire mailbox?',
    answer:
      'No. Ask OWEVIA uses your stored recovery opportunities and Gmail connection metadata — not your full mailbox. It cannot answer questions about emails OWEVIA has not imported and analyzed.',
  },
  {
    question: 'How do I disconnect Gmail?',
    answer:
      'Go to Settings → Privacy & security → Disconnect Gmail, or manage your connection from Connected accounts. Disconnecting revokes OAuth access and stops future scans. Previously imported data remains until you delete imported data or delete your account.',
  },
  {
    question: 'How do I delete imported data?',
    answer:
      'Go to Legal & Support → Delete My Data. This permanently removes stored messages, purchases, recovery opportunities, scan history, activity events, and Ask OWEVIA chat history from OWEVIA servers. Your account and Gmail connection stay unless you remove those separately.',
  },
  {
    question: 'How do I delete my OWEVIA account?',
    answer:
      'Go to Legal & Support → Delete My Account. This permanently deletes your OWEVIA account and associated server-side data, including Gmail tokens, imported data, recoveries, activity, and chat history. This cannot be undone.',
  },
  {
    question: 'How do subscriptions work?',
    answer:
      'OWEVIA offers Free, Plus, and Pro plans. Paid plans unlock additional features such as more frequent scans and higher Ask OWEVIA limits. When in-app purchases are live, billing is handled by Apple or Google according to the plan you select.',
  },
  {
    question: 'What happens when my subscription expires?',
    answer:
      'When a paid subscription expires, your account returns to the limits of your current plan (typically Free). Your stored data remains unless you delete it. You can resubscribe through the app when billing is available.',
  },
  {
    question: 'How can I contact support?',
    answer: `Email OWEVIA Support at ${LEGAL_CONTACT.supportEmail}. Include your account email and a description of the issue.`,
  },
];
