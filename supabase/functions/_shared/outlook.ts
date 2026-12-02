import type { TokenResponse } from './gmail.ts';

export const OUTLOOK_SCOPES = ['openid', 'email', 'offline_access', 'User.Read', 'Mail.Read'] as const;
export const OUTLOOK_SCOPE_STRING = OUTLOOK_SCOPES.join(' ');

const TOKEN_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
const AUTHORIZE_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize';

export function microsoftClientId() {
  return Deno.env.get('MICROSOFT_OAUTH_CLIENT_ID') ?? '';
}

export function microsoftClientSecret() {
  return Deno.env.get('MICROSOFT_OAUTH_CLIENT_SECRET') ?? '';
}

export function microsoftAuthorizeUrl(input: { clientId: string; redirectUri: string; state: string }) {
  return `${AUTHORIZE_URL}?${new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: 'code',
    response_mode: 'query',
    scope: OUTLOOK_SCOPE_STRING,
    prompt: 'select_account',
    state: input.state,
  }).toString()}`;
}

export function hasOutlookMailScope(scope?: string | null) {
  const parts = (scope ?? '').split(/[\s,]+/).filter(Boolean);
  return parts.some((item) => item === 'Mail.Read' || item.endsWith('/Mail.Read'));
}

export async function exchangeMicrosoftCode(input: { code: string; redirectUri: string; clientId: string }) {
  const secret = microsoftClientSecret();
  if (!secret) throw new Error('Set MICROSOFT_OAUTH_CLIENT_SECRET on Edge Function secrets.');
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: input.clientId,
      client_secret: secret,
      code: input.code,
      redirect_uri: input.redirectUri,
      grant_type: 'authorization_code',
      scope: OUTLOOK_SCOPE_STRING,
    }),
  });
  const json = (await response.json()) as TokenResponse & { error?: string; error_description?: string };
  if (!response.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || 'Microsoft token exchange failed.');
  }
  return json;
}

export async function refreshMicrosoftAccessToken(input: { refreshToken: string; clientId: string }) {
  const secret = microsoftClientSecret();
  if (!secret) throw new Error('Set MICROSOFT_OAUTH_CLIENT_SECRET on Edge Function secrets.');
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: input.clientId,
      client_secret: secret,
      refresh_token: input.refreshToken,
      grant_type: 'refresh_token',
      scope: OUTLOOK_SCOPE_STRING,
    }),
  });
  const json = (await response.json()) as TokenResponse & { error?: string; error_description?: string };
  if (!response.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || 'Microsoft token refresh failed. Connect Outlook again.');
  }
  return json;
}

export async function outlookAccountEmail(accessToken: string) {
  const response = await fetch('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = (await response.json()) as {
    mail?: string;
    userPrincipalName?: string;
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(json.error?.message || 'Could not read the Microsoft account email.');
  }
  const email = (json.mail || json.userPrincipalName || '').trim().toLowerCase();
  if (!email) throw new Error('Microsoft did not return an email address.');
  return email;
}

function stripHtml(value: string) {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

type GraphMessage = {
  id: string;
  conversationId?: string;
  subject?: string;
  bodyPreview?: string;
  receivedDateTime?: string;
  from?: { emailAddress?: { address?: string; name?: string } };
  body?: { content?: string; contentType?: string };
};

const OUTLOOK_SEARCH =
  'refund OR receipt OR invoice OR confirmation OR subscription OR warranty OR credit OR payment';
const OUTLOOK_KEYWORDS = /receipt|order|invoice|refund|subscription|warranty|gift card|credit|payment|confirmation/i;

async function outlookMessages(
  accessToken: string,
  url: string,
  extraHeaders: Record<string, string> = {},
) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}`, ...extraHeaders },
  });
  const json = (await response.json()) as { value?: GraphMessage[]; error?: { message?: string } };
  if (!response.ok) {
    throw new Error(json.error?.message || 'Outlook message list failed.');
  }
  return json.value ?? [];
}

export async function listOutlookMessageIds(accessToken: string, maxResults = 40, lookbackDays = 90) {
  const sinceMs = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;
  const select = '$select=id,subject,from,receivedDateTime,bodyPreview,conversationId';
  let rows: GraphMessage[] = [];
  try {
    const searchUrl = `https://graph.microsoft.com/v1.0/me/messages?$search=${encodeURIComponent(
      `"${OUTLOOK_SEARCH}"`,
    )}&$top=${Math.min(100, Math.max(maxResults * 2, 40))}&${select}`;
    rows = await outlookMessages(accessToken, searchUrl, { ConsistencyLevel: 'eventual' });
  } catch {
    rows = [];
  }
  if (rows.length === 0) {
    const since = new Date(sinceMs).toISOString();
    const filter = `receivedDateTime ge ${since}`;
    const fallbackUrl = `https://graph.microsoft.com/v1.0/me/messages?$filter=${encodeURIComponent(
      filter,
    )}&$orderby=receivedDateTime desc&$top=${Math.min(100, Math.max(maxResults * 3, 40))}&${select}`;
    rows = await outlookMessages(accessToken, fallbackUrl);
  }
  const seen = new Set<string>();
  return rows.filter((item) => {
    if (!item.id || seen.has(item.id)) return false;
    const received = item.receivedDateTime ? Date.parse(item.receivedDateTime) : 0;
    if (received && received < sinceMs) return false;
    if (!OUTLOOK_KEYWORDS.test(`${item.subject ?? ''} ${item.bodyPreview ?? ''}`)) return false;
    seen.add(item.id);
    return true;
  }).slice(0, maxResults);
}

export async function getOutlookMessage(accessToken: string, id: string) {
  const response = await fetch(
    `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(id)}?$select=id,subject,from,receivedDateTime,bodyPreview,body,conversationId`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const json = (await response.json()) as GraphMessage & { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(json.error?.message || 'Outlook message fetch failed.');
  }
  const html = json.body?.content ?? '';
  const bodyText = stripHtml(html).slice(0, 4000);
  const fromAddress = json.from?.emailAddress?.address ?? json.from?.emailAddress?.name ?? null;
  return {
    id: json.id,
    threadId: json.conversationId ?? null,
    snippet: json.bodyPreview ?? null,
    sentAt: json.receivedDateTime ?? null,
    fromAddress,
    subject: json.subject ?? null,
    bodyText,
  };
}
