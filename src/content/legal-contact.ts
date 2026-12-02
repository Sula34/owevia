/** Shared legal & support contact details for in-app legal pages. */
export const LEGAL_CONTACT = {
  operator: 'OWEVIA',
  operatorNote:
    'OWEVIA is currently operated as an individual project and is not yet registered as a company.',
  supportEmail: 'OWEVIAadmin@gmail.com',
  privacyEmail: 'OWEVIAadmin@gmail.com',
} as const;

export const LEGAL_SITE_URL = 'https://owevia.netlify.app' as const;

/** Public URLs for App Store, Google Play, and Google OAuth verification. */
export const LEGAL_PUBLIC_URLS = {
  home: `${LEGAL_SITE_URL}/`,
  how: `${LEGAL_SITE_URL}/how/`,
  plans: `${LEGAL_SITE_URL}/plans/`,
  privacy: `${LEGAL_SITE_URL}/privacy/`,
  terms: `${LEGAL_SITE_URL}/terms/`,
  faq: `${LEGAL_SITE_URL}/faq/`,
  support: `${LEGAL_SITE_URL}/support/`,
  appStore: 'https://apps.apple.com/app/owevia-money-recovery/id6807581677',
  playStore: 'https://play.google.com/store/apps/details?id=com.owevia.app',
} as const;

export const LEGAL_HOSTING_NOTE =
  'Privacy Policy and Terms of Service are also available at owevia.netlify.app.';
