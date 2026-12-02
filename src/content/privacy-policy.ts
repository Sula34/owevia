import type { LegalDocumentSection } from '@/content/legal-types';
import { LEGAL_CONTACT } from '@/content/legal-contact';

export const PRIVACY_META = {
  title: 'Privacy Policy',
  effectiveDate: 'August 31, 2026',
  lastUpdated: 'November 30, 2026',
} as const;

export const PRIVACY_INTRO = `This Privacy Policy explains how OWEVIA ("we," "our," or "us") collects, uses, stores, and protects information when you use the OWEVIA mobile application and related services.

${LEGAL_CONTACT.operatorNote}

By using OWEVIA, you agree to the practices described in this Privacy Policy and our Terms of Service.`;

export const PRIVACY_SECTIONS: LegalDocumentSection[] = [
  {
    title: 'Information we collect',
    body: `Account information
When you create an account, OWEVIA stores information needed to authenticate you and operate your account, such as your email address, display name, and sign-in provider (Apple, Google, or email/password through Supabase Auth).

Device and app information
OWEVIA may store a push notification token and platform identifier if you enable notifications. OWEVIA also stores local preferences on your device (such as onboarding completion and lock-screen notification privacy settings) using device storage.

Subscription information
If you subscribe to a paid plan, OWEVIA stores your plan tier and subscription expiry information in our database. Billing is processed by Apple or Google when in-app purchases are available — OWEVIA does not receive your full payment card number.`,
  },
  {
    title: 'Mailbox connection and OAuth',
    body: `OWEVIA connects to a mailbox only when you choose to connect and authorize access.

Gmail uses Google OAuth with the gmail.readonly scope. Outlook, Hotmail, live.com, and Microsoft 365 mail use Microsoft Graph with Mail.Read. OWEVIA does not ask for your mail password.

Mailbox connection is separate from signing in to create an OWEVIA account. You may use OWEVIA without connecting mail, but recovery scanning features require a connected mailbox.

Yahoo Mail uses Yahoo OAuth with the mail-r scope. Yahoo may require additional commercial access approval before third-party apps can read mail.

OAuth tokens are stored server-side in OWEVIA's Supabase backend. They are not stored in the mobile app.`,
  },
  {
    title: 'What Gmail information OWEVIA processes',
    body: `When you run Find My Money or when OWEVIA syncs authorized mail, OWEVIA reads relevant Gmail messages and processes information needed to identify potential recovery opportunities.

Depending on the message, this may include:
• Subject line and snippet
• Message body text (stored up to approximately 4,000 characters per message)
• Sender and date metadata
• Parsed purchase details such as merchant name, order reference, amounts, and dates

OWEVIA does not send email on your behalf, delete email, or modify your mailbox. OWEVIA scans for messages relevant to receipts, orders, subscriptions, refunds, credits, warranties, and similar purchase-related notices.`,
  },
  {
    title: 'Why Gmail access is required',
    body: `OWEVIA requests only https://www.googleapis.com/auth/gmail.readonly.

That scope is required for Find My Money, the core user-facing feature: after you connect Gmail, OWEVIA lists and reads purchase-related messages (receipts, orders, invoices, refunds, subscriptions, credits, warranties, and similar notices), extracts facts that already appear in those messages, and shows potential recovery opportunities in the app.

Narrower Gmail scopes cannot replace this. Gmail metadata-only or send-only scopes cannot read message bodies. Labels, compose, or modify scopes would be broader than needed. OWEVIA does not send, delete, label, or change mail, so write/delete scopes are not requested.

Gmail.readonly is used only to operate mailbox scanning and recovery display for the signed-in user. It is not used for advertising or resale of mailbox contents.`,
  },
  {
    title: 'Google data use',
    body: `The use of raw or derived user data received from Workspace APIs will adhere to the Google User Data Policy, including the Limited Use requirements.

Owevia does not use artificial intelligence or machine learning, and does not integrate with any third-party AI services. Owevia does not use, transfer, or sell Gmail user data to create, train, or improve AI models.`,
  },
  {
    title: 'Recovery and activity data',
    body: `OWEVIA stores data generated from authorized scans and your use of the app, including:
• Recovery opportunities (type, status, estimated amount, explanation, and evidence references)
• Extracted purchase records
• Scan job status and progress
• Activity timeline events
• Draft recovery request text you generate or save

This data is stored in OWEVIA's Supabase database and is associated with your account.`,
  },
  {
    title: 'Ask OWEVIA and AI processing',
    body: `Ask OWEVIA only answers from the user's stored recovery records in OWEVIA and from information about how to use the app, and helps draft recovery request text. It does not use AI or machine learning, does not send mailbox data to any third-party AI service, and does not process Gmail data with any AI model.

You can clear Ask OWEVIA chat history from the Ask OWEVIA screen or by deleting imported data or your account.`,
  },
  {
    title: 'Notifications',
    body: `If you enable push notifications, OWEVIA stores your Expo push token to deliver alerts about recovery opportunities and account activity.

You control lock-screen privacy preferences in notification settings. OWEVIA does not guarantee that notifications will always arrive before a merchant deadline or time-sensitive event.`,
  },
  {
    title: 'How we use information',
    body: `OWEVIA uses collected information to:
• Operate and secure your account
• Connect and sync authorized Gmail data
• Identify and display potential recovery opportunities
• Provide Ask OWEVIA responses
• Send notifications you enable
• Enforce plan limits and subscription features
• Respond to support and privacy requests
• Prevent fraud and abuse

OWEVIA does not sell your mailbox contents.`
  },
  {
    title: 'Third-party services',
    body: `OWEVIA uses third-party services to operate the app, including:
• Supabase — authentication, database, and server functions
• Google — Gmail OAuth and optional Google sign-in
• Apple — optional Apple sign-in and App Store subscriptions
• Expo — push notification delivery

These providers process information according to their own policies and OWEVIA's instructions for providing the Services.`,
  },
  {
    title: 'Data retention',
    body: `OWEVIA retains account and imported data while your account is active and as needed to provide the Services.

If you delete imported data, OWEVIA removes stored messages, purchases, recovery opportunities, scan history, activity events, and Ask OWEVIA chat history from our database while keeping your login and Gmail connection unless you disconnect or delete your account.

If you disconnect Gmail, OWEVIA revokes OAuth tokens and stops future scans. Previously imported data remains until you delete imported data or delete your account.

Certain information may be retained where reasonably necessary or legally permitted for security, fraud prevention, dispute resolution, or legal compliance.`,
  },
  {
    title: 'Deleting imported data',
    body: `You may delete imported Gmail and recovery data from Legal & Support → Delete My Data.

This removes from OWEVIA's servers:
• Stored Gmail message records
• Extracted purchases
• Recovery opportunities
• Scan jobs
• Activity events
• Ask OWEVIA chat history

Your OWEVIA account and Gmail connection remain unless you disconnect Gmail or delete your account.`,
  },
  {
    title: 'Deleting your account',
    body: `You may delete your OWEVIA account from Legal & Support → Delete My Account.

Account deletion permanently removes:
• Your OWEVIA authentication account
• Connected Gmail tokens and connection records
• Imported messages, purchases, and recovery opportunities
• Activity history and scan records
• Ask OWEVIA chat history
• Plan and push token records associated with your account

OWEVIA revokes Google OAuth tokens for connected Gmail accounts during account deletion. Deletion does not remove data held by third parties such as Apple or Google under their own retention policies.`,
  },
  {
    title: 'Security',
    body: `OWEVIA uses reasonable technical and organizational measures to protect information, including server-side storage of OAuth tokens with restricted access and authenticated API access.

No method of transmission or storage is completely secure. OWEVIA does not claim certifications it has not verified.`,
  },
  {
    title: 'Your rights and choices',
    body: `You may:
• Disconnect Gmail at any time
• Delete imported data at any time
• Delete your account at any time
• Clear Ask OWEVIA chat history
• Contact OWEVIA with privacy questions or requests

Depending on your location, you may have additional rights under applicable privacy laws. OWEVIA will respond to valid requests as required by law.`,
  },
  {
    title: 'Children',
    body: `OWEVIA is not intended for children under 13. We do not knowingly collect personal information from children under 13.`,
  },
  {
    title: 'Changes to this Privacy Policy',
    body: `OWEVIA may update this Privacy Policy as the Services or legal requirements change. The "Last updated" date will reflect the current version.

Where required, OWEVIA will provide notice of material changes.`,
  },
  {
    title: 'Contact',
    body: `Privacy questions and requests may be directed to:

OWEVIA
${LEGAL_CONTACT.privacyEmail}`,
  },
];

/** Structured for future public hosting — same content as in-app Privacy Policy. */
export const PRIVACY_DOCUMENT = {
  meta: PRIVACY_META,
  intro: PRIVACY_INTRO,
  sections: PRIVACY_SECTIONS,
} as const;
