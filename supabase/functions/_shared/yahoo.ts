import type { TokenResponse } from './gmail.ts';

export const YAHOO_OPENID_SCOPES = ['openid', 'email'] as const;
export const YAHOO_MAIL_SCOPE = 'mail-r';

function yahooMailScopeEnabled() {
  const value = (Deno.env.get('YAHOO_MAIL_SCOPE_ENABLED') ?? '').trim().toLowerCase();
  return value === '1' || value === 'true' || value === 'yes';
}

export const YAHOO_SCOPES = yahooMailScopeEnabled()
  ? ([...YAHOO_OPENID_SCOPES, YAHOO_MAIL_SCOPE] as const)
  : YAHOO_OPENID_SCOPES;
export const YAHOO_SCOPE_STRING = YAHOO_SCOPES.join(' ');

const AUTHORIZE_URL = 'https://api.login.yahoo.com/oauth2/request_auth';
const TOKEN_URL = 'https://api.login.yahoo.com/oauth2/get_token';

export function yahooClientId() {
  return Deno.env.get('YAHOO_OAUTH_CLIENT_ID') ?? '';
}

export function yahooClientSecret() {
  return Deno.env.get('YAHOO_OAUTH_CLIENT_SECRET') ?? '';
}

function basicAuth(clientId: string, secret: string) {
  return `Basic ${btoa(`${clientId}:${secret}`)}`;
}

function queryString(params: Record<string, string>) {
  return Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

export function yahooAuthorizeUrl(input: { clientId: string; redirectUri: string; state: string }) {
  return `${AUTHORIZE_URL}?${queryString({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: 'code',
    scope: YAHOO_SCOPE_STRING,
    nonce: crypto.randomUUID(),
    state: input.state,
  })}`;
}

export function hasYahooMailScope(scope?: string | null) {
  return (scope ?? '').split(/[\s,]+/).includes('mail-r');
}

async function yahooToken(body: URLSearchParams, clientId: string) {
  const secret = yahooClientSecret();
  if (!secret) throw new Error('Set YAHOO_OAUTH_CLIENT_SECRET on Edge Function secrets.');
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: basicAuth(clientId, secret),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  const json = (await response.json()) as TokenResponse & {
    error?: string;
    error_description?: string;
    xoauth_yahoo_error?: string;
  };
  if (!response.ok || !json.access_token) {
    throw new Error(
      json.error_description ||
        json.error ||
        json.xoauth_yahoo_error ||
        'Yahoo token exchange failed. Mail read may still need Yahoo commercial access approval.',
    );
  }
  return json;
}

export async function exchangeYahooCode(input: { code: string; redirectUri: string; clientId: string }) {
  return yahooToken(
    new URLSearchParams({
      grant_type: 'authorization_code',
      code: input.code,
      redirect_uri: input.redirectUri,
    }),
    input.clientId,
  );
}

export async function refreshYahooAccessToken(input: { refreshToken: string; clientId: string }) {
  return yahooToken(
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: input.refreshToken,
    }),
    input.clientId,
  );
}

export async function yahooAccountEmail(accessToken: string) {
  const response = await fetch('https://api.login.yahoo.com/openid/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = (await response.json()) as { email?: string; error?: { message?: string } };
  if (!response.ok) {
    throw new Error(json.error?.message || 'Could not read the Yahoo account email.');
  }
  const email = (json.email ?? '').trim().toLowerCase();
  if (!email) throw new Error('Yahoo did not return an email address. Enable OpenID email on the Yahoo app.');
  return email;
}

type ImapMessage = {
  id: string;
  threadId: string | null;
  snippet: string | null;
  sentAt: string | null;
  fromAddress: string | null;
  subject: string | null;
  bodyText: string;
};

function encodeUtf8(value: string) {
  return new TextEncoder().encode(value);
}

function xoauth2(email: string, accessToken: string) {
  const raw = `user=${email}\u0001auth=Bearer ${accessToken}\u0001\u0001`;
  let binary = '';
  for (const byte of encodeUtf8(raw)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function imapDate(lookbackDays: number) {
  const date = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getUTCDate()}-${months[date.getUTCMonth()]}-${date.getUTCFullYear()}`;
}

const KEYWORDS = /receipt|order|invoice|refund|subscription|warranty|gift card|credit|payment|confirmation/i;

async function readImap(conn: Deno.Conn, untilTag?: string) {
  const decoder = new TextDecoder();
  let buffer = '';
  const reader = conn.readable.getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      if (untilTag && new RegExp(`^${untilTag} (OK|NO|BAD)`, 'm').test(buffer)) break;
      if (!untilTag && (buffer.includes('\r\n+ ') || buffer.endsWith('\r\n+') || buffer.includes('\n+ '))) break;
      if (buffer.length > 2_000_000) break;
    }
  } finally {
    reader.releaseLock();
  }
  return buffer;
}

async function writeImap(conn: Deno.Conn, line: string) {
  const writer = conn.writable.getWriter();
  await writer.write(encodeUtf8(`${line}\r\n`));
  writer.releaseLock();
}

function headerField(raw: string, name: string) {
  const match = raw.match(new RegExp(`^${name}:\\s*(.+)$`, 'im'));
  return match?.[1]?.replace(/\s+/g, ' ').trim() ?? null;
}

export async function listYahooMessages(
  accessToken: string,
  email: string,
  maxResults = 40,
  lookbackDays = 90,
): Promise<ImapMessage[]> {
  let conn: Deno.TlsConn | null = null;
  try {
    conn = await Deno.connectTls({ hostname: 'imap.mail.yahoo.com', port: 993 });
    await readImap(conn);
    await writeImap(conn, `a1 AUTHENTICATE XOAUTH2 ${xoauth2(email, accessToken)}`);
    const auth = await readImap(conn, 'a1');
    if (!/^a1 OK/m.test(auth)) {
      throw new Error(
        'Yahoo signed you in, but it did not grant mail access. Find My Money cannot read that inbox until Yahoo approves mail read for OWEVIA.',
      );
    }
    await writeImap(conn, 'a2 SELECT INBOX');
    const selected = await readImap(conn, 'a2');
    if (!/^a2 OK/m.test(selected)) throw new Error('Could not open the Yahoo inbox.');

    await writeImap(conn, `a3 UID SEARCH SINCE ${imapDate(lookbackDays)}`);
    const search = await readImap(conn, 'a3');
    const ids = [...(search.match(/\* SEARCH([^\r\n]*)/)?.[1] ?? '').trim().split(/\s+/).filter(Boolean)].slice(
      -maxResults * 3,
    );
    const messages: ImapMessage[] = [];
    for (const uid of ids.slice(-maxResults * 2)) {
      await writeImap(
        conn,
        `a4 UID FETCH ${uid} (BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE)] BODY.PEEK[TEXT]<0.4000>)`,
      );
      const fetched = await readImap(conn, 'a4');
      const header = fetched;
      const subject = headerField(header, 'Subject') ?? '';
      const fromAddress = headerField(header, 'From');
      const dateRaw = headerField(header, 'Date');
      const textMatch = fetched.match(/BODY\[TEXT\][^\{]*\{(\d+)\}\r\n([\s\S]*?)\r\na4 /);
      const bodyText = (textMatch?.[2] ?? fetched)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 4000);
      if (!KEYWORDS.test(`${subject} ${bodyText}`)) continue;
      messages.push({
        id: uid,
        threadId: uid,
        snippet: bodyText.slice(0, 180) || null,
        sentAt: dateRaw ? new Date(dateRaw).toISOString() : null,
        fromAddress,
        subject: subject || null,
        bodyText,
      });
      if (messages.length >= maxResults) break;
    }
    await writeImap(conn, 'a5 LOGOUT').catch(() => undefined);
    return messages;
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error('Yahoo mail read failed.');
  } finally {
    try {
      conn?.close();
    } catch {
      // ignore
    }
  }
}
