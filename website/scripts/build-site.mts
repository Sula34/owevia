import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FAQ_ITEMS } from '../../src/content/faq.ts';
import { LEGAL_CONTACT, LEGAL_PUBLIC_URLS } from '../../src/content/legal-contact.ts';
import {
  PLAN_LIMITS,
  PLUS_PRICE_MONTHLY,
  PLUS_PRICE_YEARLY,
  PRO_PRICE_MONTHLY,
  PRO_PRICE_YEARLY,
} from '../../src/lib/plan.ts';
import {
  PRIVACY_INTRO,
  PRIVACY_META,
  PRIVACY_SECTIONS,
} from '../../src/content/privacy-policy.ts';
import {
  TERMS_INTRO,
  TERMS_META,
  TERMS_SECTIONS,
} from '../../src/content/terms-of-service.ts';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const websiteDir = path.resolve(rootDir, '..');
const distDir = path.resolve(websiteDir, 'dist');
const siteUrl =
  process.env.SITE_URL?.replace(/\/$/, '') ??
  process.env.URL?.replace(/\/$/, '') ??
  'https://owevia.netlify.app';

type PageMeta = {
  title: string;
  description: string;
  path: string;
};

const NAV_LINKS = [
  { href: '/how/', label: 'How it works' },
  { href: '/plans/', label: 'Plans' },
  { href: '/faq/', label: 'FAQ' },
  { href: '/support/', label: 'Support' },
] as const;

const APP_STORE_URL = process.env.APP_STORE_URL?.trim() || LEGAL_PUBLIC_URLS.appStore;
const PLAY_STORE_URL = process.env.PLAY_STORE_URL?.trim() || LEGAL_PUBLIC_URLS.playStore;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBody(text: string) {
  const lines = text.split('\n');
  const parts: string[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length) {
      parts.push(`<ul>${listItems.join('')}</ul>`);
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    if (trimmed.startsWith('• ')) {
      listItems.push(`<li>${escapeHtml(trimmed.slice(2))}</li>`);
      continue;
    }
    flushList();
    parts.push(`<p>${escapeHtml(line)}</p>`);
  }
  flushList();
  return parts.join('');
}

function renderHead(meta: PageMeta) {
  const url = `${siteUrl}${meta.path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${escapeHtml(meta.description)}" />
  <meta name="theme-color" content="#0B1B3A" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#070B14" media="(prefers-color-scheme: dark)" />
  <link rel="canonical" href="${url}" />
  <meta property="og:site_name" content="OWEVIA" />
  <meta property="og:title" content="${escapeHtml(meta.title)}" />
  <meta property="og:description" content="${escapeHtml(meta.description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${siteUrl}/logo.png" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
  <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
  <meta name="twitter:image" content="${siteUrl}/logo.png" />
  <link rel="icon" href="/logo.png" type="image/png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/styles/global.css" />
</head>`;
}

function renderLayout(meta: PageMeta, mainHtml: string, activePath = '') {
  const nav = NAV_LINKS.map(
    (link) =>
      `<a href="${link.href}" class="site-nav__link${activePath === link.href ? ' is-active' : ''}">${link.label}</a>`,
  ).join('');

  return `${renderHead(meta)}
<body>
  <div class="page-bg" aria-hidden="true"></div>
  <header class="site-header">
    <div class="container site-header__inner">
      <a href="/" class="brand" aria-label="OWEVIA home">
        <img src="/logo.png" alt="" class="brand__logo" width="44" height="44" />
        <span class="brand__name">OWEVIA</span>
      </a>
      <nav class="site-nav" aria-label="Primary">${nav}</nav>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">
        <span></span><span></span>
      </button>
    </div>
    <nav id="mobile-nav" class="mobile-nav" aria-label="Mobile" hidden>${nav}</nav>
  </header>
  <main class="site-main">${mainHtml}</main>
  <footer class="site-footer">
    <div class="container site-footer__inner">
      <div>
        <p class="site-footer__brand">OWEVIA</p>
        <p class="site-footer__note">${escapeHtml(LEGAL_CONTACT.operatorNote)}</p>
      </div>
      <div class="site-footer__links">
        <a href="/how/">How it works</a>
        <a href="/plans/">Plans</a>
        <a href="/privacy/">Privacy Policy</a>
        <a href="/terms/">Terms of Service</a>
        <a href="/faq/">FAQ</a>
        <a href="/support/">Support</a>
      </div>
      <p class="site-footer__contact"><a href="mailto:${LEGAL_CONTACT.supportEmail}">${LEGAL_CONTACT.supportEmail}</a></p>
    </div>
  </footer>
  <script src="/scripts/site.js" defer></script>
</body>
</html>`;
}

function storeButtons() {
  return `<div class="hero__actions">
      <a class="button button--primary" href="${APP_STORE_URL}">Get on iPhone</a>
      <a class="button button--primary" href="${PLAY_STORE_URL}">Get on Android</a>
      <a class="button button--secondary" href="/how/">How it works</a>
    </div>`;
}

function mailLogos() {
  return `<div class="mail-strip" aria-label="Gmail, Outlook, Hotmail, and Yahoo Mail">
      <span class="mail-mark mail-mark--gmail" title="Gmail">Gmail</span>
      <span class="mail-mark mail-mark--outlook" title="Outlook">Outlook</span>
      <span class="mail-mark mail-mark--hotmail" title="Hotmail">Hotmail</span>
      <span class="mail-mark mail-mark--yahoo" title="Yahoo Mail">Yahoo</span>
    </div>`;
}

function howSections() {
  return `<section class="section">
      <p class="eyebrow">How it works</p>
      <h2>Find it. Claim it. Get it back.</h2>
      <p class="section__lead">The same flow as the app. OWEVIA does not invent recoveries or send requests for you.</p>
      <div class="step-grid">
        <article class="feature-card"><p class="step-kicker">1 · FIND</p><h3>Connect mail and scan</h3><p>Authorize Gmail, Outlook, Hotmail, or Yahoo Mail. Run Find My Money. OWEVIA reads purchase-related mail you allow on the server.</p></article>
        <article class="feature-card"><p class="step-kicker">2 · REVIEW</p><h3>See the evidence</h3><p>Open opportunities show why they were detected, with amounts from your mail — not placeholder money.</p></article>
        <article class="feature-card"><p class="step-kicker">3 · CLAIM</p><h3>You take the next step</h3><p>OWEVIA can draft suggested language. You review it and contact the merchant or provider yourself.</p></article>
        <article class="feature-card"><p class="step-kicker">4 · RECOVER</p><h3>Track the result</h3><p>Follow status in Recoveries and Activity. Ask OWEVIA about stored records only.</p></article>
      </div>
    </section>`;
}

function mailboxSection() {
  return `<section class="section">
      <p class="eyebrow">Mailboxes</p>
      <h2>Connect the mail you actually use</h2>
      <p class="section__lead">Read-only. Separate from signing in to OWEVIA. OWEVIA never asks for your mail password.</p>
      ${mailLogos()}
      <div class="hero__features">
        <article class="feature-card"><h3>Gmail</h3><p>Google OAuth with gmail.readonly. Google may show an unverified-app warning until Google finishes verification.</p></article>
        <article class="feature-card"><h3>Outlook / Hotmail</h3><p>Microsoft sign-in for Outlook, Hotmail, live.com, and Microsoft 365 mail. Mail.Read only.</p></article>
        <article class="feature-card"><h3>Yahoo Mail</h3><p>Yahoo OAuth mail-r. Yahoo sometimes requires extra commercial approval before read access works.</p></article>
      </div>
    </section>`;
}

function appSections() {
  return `<section class="section">
      <p class="eyebrow">In the app</p>
      <h2>What you can do after you download</h2>
      <div class="hero__features">
        <article class="feature-card"><h3>Home</h3><p>See potential money found from real scans, your next step, and opportunities that need attention.</p></article>
        <article class="feature-card"><h3>Find My Money</h3><p>A real scan of authorized mail. Free is one scan every 7 days. Plus and Pro can scan without that wait.</p></article>
        <article class="feature-card"><h3>Recoveries</h3><p>Review evidence, prepare a request, and track follow-up. Empty until a scan finds supported evidence.</p></article>
        <article class="feature-card"><h3>Ask OWEVIA</h3><p>Questions about your stored recoveries. It does not see your full mailbox and does not invent amounts.</p></article>
        <article class="feature-card"><h3>Credits &amp; Activity</h3><p>Credits and warranties when your plan includes them. Activity shows scan and connection events.</p></article>
        <article class="feature-card"><h3>Privacy controls</h3><p>Disconnect a mailbox, delete imported data, or delete your account from Settings.</p></article>
      </div>
    </section>`;
}

function trustSection() {
  return `<section class="section">
      <p class="eyebrow">Trust</p>
      <h2>No fake recoveries. No mail passwords.</h2>
      <div class="hero__features">
        <article class="feature-card"><h3>Read-only mail</h3><p>OWEVIA cannot send, delete, or change your email.</p></article>
        <article class="feature-card"><h3>You stay in control</h3><p>OWEVIA does not automatically request refunds or cancel subscriptions for you.</p></article>
        <article class="feature-card"><h3>Not a guarantee</h3><p>Amounts are potential values from evidence. Merchants and banks decide the outcome.</p></article>
      </div>
    </section>`;
}

function plansGrid() {
  return `<div class="plan-grid">
      <article class="plan-card">
        <h3>Free</h3>
        <p class="plan-price">$0</p>
        <ul>
          <li>${PLAN_LIMITS.free.maxMailboxes} mailbox</li>
          <li>1 Find My Money scan / 7 days</li>
          <li>${PLAN_LIMITS.free.lookbackDays}-day lookback</li>
          <li>${PLAN_LIMITS.free.chatPerDay} Ask OWEVIA / day</li>
          <li>Basic find types</li>
        </ul>
      </article>
      <article class="plan-card plan-card--featured">
        <h3>Plus</h3>
        <p class="plan-price">${PLUS_PRICE_MONTHLY}<span> / month</span></p>
        <p class="plan-alt">or ${PLUS_PRICE_YEARLY} / year</p>
        <ul>
          <li>${PLAN_LIMITS.plus.maxMailboxes} mailboxes</li>
          <li>Unlimited scans</li>
          <li>24-month lookback</li>
          <li>${PLAN_LIMITS.plus.chatPerDay} Ask OWEVIA / day</li>
          <li>Credits + warranty finds</li>
        </ul>
      </article>
      <article class="plan-card">
        <h3>Pro</h3>
        <p class="plan-price">${PRO_PRICE_MONTHLY}<span> / month</span></p>
        <p class="plan-alt">or ${PRO_PRICE_YEARLY} / year</p>
        <ul>
          <li>${PLAN_LIMITS.pro.maxMailboxes} mailboxes</li>
          <li>Unlimited scans</li>
          <li>24-month lookback</li>
          <li>${PLAN_LIMITS.pro.chatPerDay} Ask OWEVIA / day</li>
          <li>Credits, warranty, and monitoring</li>
        </ul>
      </article>
    </div>
    <p class="hero__note">Paid plans are purchased in the iOS or Android app through Apple or Google. Reference prices above may differ from live store prices.</p>`;
}

function renderHome() {
  return `<section class="hero container">
    <div class="hero__card">
      <img src="/logo.png" alt="OWEVIA logo" class="hero__logo" width="120" height="120" />
      <p class="eyebrow">Money recovery, made clear</p>
      <h1>Find it. Claim it. Get it back.</h1>
      <p class="hero__copy">
        OWEVIA looks for legitimate refunds, credits, duplicate charges, unused balances, and billing issues
        in mail you authorize. Real evidence only. No fake amounts.
      </p>
      ${storeButtons()}
      <p class="hero__note">Available on iOS and Android as OWEVIA Money Recovery.</p>
      ${mailLogos()}
    </div>
    ${howSections()}
    ${mailboxSection()}
    ${appSections()}
    ${trustSection()}
    <section class="section" id="plans">
      <p class="eyebrow">Plans</p>
      <h2>Start free. Upgrade in the app.</h2>
      ${plansGrid()}
    </section>
  </section>`;
}

function renderHow() {
  return `<section class="container content-page">
    <header class="page-header">
      <p class="eyebrow">How it works</p>
      <h1>The same path as the OWEVIA app</h1>
      <p>Connect mail, scan, review evidence, then you claim. Nothing is recovered automatically.</p>
    </header>
    ${howSections()}
    ${mailboxSection()}
    ${appSections()}
    ${trustSection()}
    ${storeButtons()}
  </section>`;
}

function renderPlans() {
  return `<section class="container content-page">
    <header class="page-header">
      <p class="eyebrow">Plans</p>
      <h1>Free, Plus, and Pro</h1>
      <p>Limits match the app. Subscribe from Settings → Subscription on iPhone or Android.</p>
    </header>
    ${plansGrid()}
    ${storeButtons()}
  </section>`;
}

function renderLegalDocument(options: {
  title: string;
  effectiveDate: string;
  lastUpdated: string;
  intro: string;
  sections: { title: string; body: string }[];
}) {
  const sectionsHtml = options.sections
    .map(
      (section) => `<section class="legal-section">
        <h2>${escapeHtml(section.title)}</h2>
        <div class="legal-body">${formatBody(section.body)}</div>
      </section>`,
    )
    .join('');

  return `<article class="container legal-page">
    <header class="legal-header">
      <h1>${escapeHtml(options.title)}</h1>
      <p class="legal-meta">Effective: ${escapeHtml(options.effectiveDate)}</p>
      <p class="legal-meta">Last updated: ${escapeHtml(options.lastUpdated)}</p>
    </header>
    <div class="legal-intro">${formatBody(options.intro)}</div>
    ${sectionsHtml}
    <section class="legal-section legal-contact">
      <h2>Contact</h2>
      <div class="legal-body">
        <p>OWEVIA</p>
        <p><a href="mailto:${LEGAL_CONTACT.supportEmail}">${LEGAL_CONTACT.supportEmail}</a></p>
      </div>
    </section>
  </article>`;
}

function renderFaq() {
  const items = FAQ_ITEMS.map(
    (item) => `<article class="faq-item">
      <h2>${escapeHtml(item.question)}</h2>
      <p>${escapeHtml(item.answer)}</p>
    </article>`,
  ).join('');

  return `<section class="container content-page">
    <header class="page-header">
      <h1>OWEVIA FAQ &amp; Help</h1>
      <p>Common questions about Gmail access, recoveries, Ask OWEVIA, subscriptions, and your account.</p>
    </header>
    <div class="faq-list">${items}</div>
    <section class="support-card">
      <h2>Still need help?</h2>
      <p>Email <a href="mailto:${LEGAL_CONTACT.supportEmail}">${LEGAL_CONTACT.supportEmail}</a> with your account email and a short description of the issue.</p>
    </section>
  </section>`;
}

function renderSupport() {
  return `<section class="container content-page">
    <header class="page-header">
      <h1>How can we help?</h1>
      <p>OWEVIA support is handled by email. There is no ticket system — send us a message and we will respond as soon as we can.</p>
    </header>
    <section class="support-card support-card--primary">
      <h2>Email support</h2>
      <p><a class="support-email" href="mailto:${LEGAL_CONTACT.supportEmail}?subject=OWEVIA%20support">${LEGAL_CONTACT.supportEmail}</a></p>
      <p>Include your OWEVIA account email and a clear description of the issue. Do not include full email contents unless necessary.</p>
    </section>
    <section class="support-card">
      <h2>Get the app</h2>
      <p>OWEVIA is a mobile app. Download it, create an account, then connect Gmail, Outlook, Hotmail, or Yahoo Mail.</p>
      ${storeButtons()}
    </section>
    <section class="support-links">
      <h2>Helpful links</h2>
      <div class="support-links__grid">
        <a class="link-card" href="/how/">How it works</a>
        <a class="link-card" href="/plans/">Plans</a>
        <a class="link-card" href="/faq/">FAQ &amp; Help</a>
        <a class="link-card" href="/privacy/">Privacy Policy</a>
        <a class="link-card" href="/terms/">Terms of Service</a>
      </div>
    </section>
  </section>`;
}

function writePage(relativeDir: string, filename: string, html: string) {
  const dir = relativeDir ? path.join(distDir, relativeDir) : distDir;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, filename), html, 'utf8');
}

mkdirSync(distDir, { recursive: true });
cpSync(path.join(websiteDir, 'public'), distDir, { recursive: true });
mkdirSync(path.join(distDir, 'styles'), { recursive: true });
mkdirSync(path.join(distDir, 'scripts'), { recursive: true });
writeFileSync(path.join(distDir, 'styles/global.css'), readFileSync(path.join(websiteDir, 'src/styles/global.css'), 'utf8'));
writeFileSync(path.join(distDir, 'scripts/site.js'), readFileSync(path.join(websiteDir, 'src/shared/site.js'), 'utf8'));

writePage('', 'index.html', renderLayout({
  title: 'OWEVIA — Find it. Claim it. Get it back.',
  description:
    'OWEVIA finds potential refunds, credits, and billing issues in Gmail, Outlook, Hotmail, or Yahoo Mail you authorize. Available on iOS and Android.',
  path: '/',
}, renderHome()));

writePage('how', 'index.html', renderLayout({
  title: 'How OWEVIA works',
  description: 'Connect mail, run Find My Money, review evidence, and take the next step yourself.',
  path: '/how/',
}, renderHow(), '/how/'));

writePage('plans', 'index.html', renderLayout({
  title: 'OWEVIA plans — Free, Plus, and Pro',
  description: 'Compare Free, Plus, and Pro limits for mailboxes, scans, lookback, and Ask OWEVIA.',
  path: '/plans/',
}, renderPlans(), '/plans/'));

writePage('privacy', 'index.html', renderLayout({
  title: 'OWEVIA Privacy Policy',
  description: 'How OWEVIA collects, uses, stores, and protects your information, including Gmail read-only access.',
  path: '/privacy/',
}, renderLegalDocument({
  title: PRIVACY_META.title,
  effectiveDate: PRIVACY_META.effectiveDate,
  lastUpdated: PRIVACY_META.lastUpdated,
  intro: PRIVACY_INTRO,
  sections: PRIVACY_SECTIONS,
}), '/privacy/'));

writePage('terms', 'index.html', renderLayout({
  title: 'OWEVIA Terms of Service',
  description: 'Terms governing your use of the OWEVIA mobile application and related services.',
  path: '/terms/',
}, renderLegalDocument({
  title: TERMS_META.title,
  effectiveDate: TERMS_META.effectiveDate,
  lastUpdated: TERMS_META.lastUpdated,
  intro: TERMS_INTRO,
  sections: TERMS_SECTIONS,
}), '/terms/'));

writePage('faq', 'index.html', renderLayout({
  title: 'OWEVIA FAQ & Help',
  description: 'Answers about OWEVIA, Gmail access, recoveries, Ask OWEVIA, subscriptions, and account deletion.',
  path: '/faq/',
}, renderFaq(), '/faq/'));

writePage('support', 'index.html', renderLayout({
  title: 'OWEVIA Support',
  description: 'Contact OWEVIA support by email for help with the app, Gmail connection, and account questions.',
  path: '/support/',
}, renderSupport(), '/support/'));

writeFileSync(
  path.join(distDir, '_redirects'),
  `/privacy      /privacy/index.html     200
/terms        /terms/index.html       200
/faq          /faq/index.html         200
/support      /support/index.html     200
/how          /how/index.html         200
/plans        /plans/index.html       200
/privacy/     /privacy/index.html     200
/terms/       /terms/index.html       200
/faq/         /faq/index.html         200
/support/     /support/index.html     200
/how/         /how/index.html         200
/plans/       /plans/index.html       200
`,
  'utf8',
);

writeFileSync(
  path.join(distDir, '404.html'),
  renderLayout(
    {
      title: 'Page not found — OWEVIA',
      description: 'This OWEVIA page could not be found.',
      path: '/404/',
    },
    `<section class="container content-page">
      <header class="page-header">
        <h1>Page not found</h1>
        <p>The page you requested is not on this site. Try one of the links below.</p>
      </header>
      <section class="support-links">
        <div class="support-links__grid">
          <a class="link-card" href="/">Home</a>
          <a class="link-card" href="/how/">How it works</a>
          <a class="link-card" href="/plans/">Plans</a>
          <a class="link-card" href="/privacy/">Privacy Policy</a>
          <a class="link-card" href="/terms/">Terms of Service</a>
          <a class="link-card" href="/faq/">FAQ</a>
          <a class="link-card" href="/support/">Support</a>
        </div>
      </section>
    </section>`,
  ),
  'utf8',
);

for (const file of ['index.html', 'privacy/index.html', 'terms/index.html', 'faq/index.html', 'support/index.html', 'how/index.html', 'plans/index.html', '_redirects']) {
  const full = path.join(distDir, file);
  if (!existsSync(full)) {
    throw new Error(`Build verification failed: missing ${file}`);
  }
}

console.log(`Built OWEVIA website to ${distDir}`);
console.log('Pages: /  /how/  /plans/  /privacy/  /terms/  /faq/  /support/');
