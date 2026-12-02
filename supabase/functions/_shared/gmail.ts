export type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
};

export const GMAIL_READONLY_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';

export const GMAIL_MISSING_SCOPE_MESSAGE =
  'Gmail was connected without mail read access. Open Connect Gmail, tap Reconnect, and allow OWEVIA to view your email messages. Do not uncheck that permission.';

export function explainGmailApiError(message: string) {
  const lower = message.toLowerCase();
  if (
    (lower.includes('insufficient') && (lower.includes('scope') || lower.includes('authentication'))) ||
    lower.includes('insufficientauthentication')
  ) {
    return GMAIL_MISSING_SCOPE_MESSAGE;
  }
  if (
    lower.includes('invalid_grant') ||
    lower.includes('invalid credentials') ||
    lower.includes('token has been expired or revoked') ||
    lower.includes('unauthenticated')
  ) {
    return 'Gmail access expired or was revoked. Connect Gmail again.';
  }
  if (lower.includes('mail service not enabled') || lower.includes('failedprecondition')) {
    return 'This Google account does not have Gmail enabled.';
  }
  if (
    lower.includes('ratelimit') ||
    lower.includes('rate limit') ||
    lower.includes('userratelimitexceeded') ||
    lower.includes('resource_exhausted')
  ) {
    return 'Gmail is temporarily rate-limited. Wait a minute and try the scan again.';
  }
  return message;
}

export function hasGmailReadonlyScope(scope?: string | null) {
  return (scope ?? '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .includes(GMAIL_READONLY_SCOPE);
}

export async function gmailAccountEmail(accessToken: string) {
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = (await response.json()) as {
    emailAddress?: string;
    error?: { message?: string };
  };
  if (!response.ok || !json.emailAddress) {
    throw new Error(explainGmailApiError(json.error?.message || 'Gmail access was not granted.'));
  }
  return json.emailAddress.toLowerCase();
}

export async function exchangeGoogleCode(input: {
  code: string;
  redirectUri: string;
  clientId: string;
  codeVerifier?: string;
}) {
  const clientSecret = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') ?? '';
  const body = new URLSearchParams({
    code: input.code,
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    grant_type: 'authorization_code',
  });
  if (input.codeVerifier) body.set('code_verifier', input.codeVerifier);
  if (clientSecret) body.set('client_secret', clientSecret);

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = (await response.json()) as TokenResponse & { error?: string; error_description?: string };
  if (!response.ok) {
    throw new Error(explainGmailApiError(json.error_description || json.error || 'Google token exchange failed.'));
  }
  if (!json.access_token) throw new Error('Google did not return an access token.');
  return json;
}

export async function refreshGoogleAccessToken(input: { refreshToken: string; clientId: string }) {
  const clientSecret = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') ?? '';
  const body = new URLSearchParams({
    refresh_token: input.refreshToken,
    client_id: input.clientId,
    grant_type: 'refresh_token',
  });
  if (clientSecret) body.set('client_secret', clientSecret);
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = (await response.json()) as TokenResponse & { error?: string; error_description?: string };
  if (!response.ok) {
    throw new Error(explainGmailApiError(json.error_description || json.error || 'Google token refresh failed.'));
  }
  return json;
}

export async function googleUserEmail(accessToken: string) {
  const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = (await response.json()) as { email?: string; error?: { message?: string } };
  if (!response.ok || !json.email) {
    throw new Error(json.error?.message || 'Could not read the Gmail account email.');
  }
  return json.email.toLowerCase();
}

type GmailHeader = { name: string; value: string };
type GmailPart = {
  mimeType?: string;
  filename?: string;
  body?: { data?: string; size?: number };
  parts?: GmailPart[];
};

function decodeBase64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  try {
    return atob(padded);
  } catch {
    return '';
  }
}

function collectText(part: GmailPart | undefined): string {
  if (!part) return '';
  if ((part.mimeType === 'text/plain' || part.mimeType === 'text/html') && part.body?.data) {
    const decoded = decodeBase64Url(part.body.data);
    return part.mimeType === 'text/html' ? decoded.replace(/<[^>]+>/g, ' ') : decoded;
  }
  return (part.parts ?? []).map(collectText).join('\n');
}

function header(headers: GmailHeader[] | undefined, name: string) {
  return headers?.find((item) => item.name.toLowerCase() === name.toLowerCase())?.value ?? null;
}

function gmailNewerThan(lookbackDays: number) {
  if (lookbackDays >= 700) return 'newer_than:2y';
  return `newer_than:${lookbackDays}d`;
}

export async function listRelevantMessageIds(
  accessToken: string,
  maxResults = 40,
  lookbackDays = 90,
) {
  const query = encodeURIComponent(
    `${gmailNewerThan(lookbackDays)} (subject:receipt OR subject:order OR subject:invoice OR subject:refund OR subject:subscription OR subject:warranty OR subject:"gift card" OR subject:credit OR subject:"your order" OR subject:payment OR "order confirmation")`,
  );
  const response = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=${query}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const json = (await response.json()) as { messages?: { id: string; threadId: string }[]; error?: { message?: string } };
  if (!response.ok) {
    throw new Error(explainGmailApiError(json.error?.message || 'Gmail message list failed.'));
  }
  return json.messages ?? [];
}

export async function getGmailMessage(accessToken: string, id: string) {
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=full`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = (await response.json()) as {
    id: string;
    threadId?: string;
    snippet?: string;
    internalDate?: string;
    payload?: { headers?: GmailHeader[]; mimeType?: string; body?: { data?: string }; parts?: GmailPart[] };
    error?: { message?: string };
  };
  if (!response.ok) throw new Error(explainGmailApiError(json.error?.message || 'Gmail message fetch failed.'));
  const headers = json.payload?.headers;
  const bodyText = collectText(json.payload as GmailPart);
  return {
    id: json.id,
    threadId: json.threadId ?? null,
    snippet: json.snippet ?? null,
    sentAt: json.internalDate ? new Date(Number(json.internalDate)).toISOString() : null,
    fromAddress: header(headers, 'From'),
    subject: header(headers, 'Subject'),
    bodyText: bodyText.replace(/\s+/g, ' ').trim().slice(0, 4000),
  };
}
