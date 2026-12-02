const encoder = new TextEncoder();

export type OAuthState = {
  userId: string;
  returnTo: string;
  clientId: string;
  exp: number;
};

function b64url(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function hmacKey() {
  const secret = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!secret) throw new Error('GOOGLE_OAUTH_CLIENT_SECRET is not set on the server.');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

export function isAllowedReturnTo(url: string) {
  return (
    url.startsWith('owevia://') ||
    url.startsWith('exp://') ||
    url.startsWith('http://localhost') ||
    url.startsWith('http://127.0.0.1')
  );
}

export async function signOAuthState(state: OAuthState) {
  const payload = b64url(encoder.encode(JSON.stringify(state)));
  const key = await hmacKey();
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
  return `${payload}.${b64url(signature)}`;
}

export async function signYahooOAuthState(state: OAuthState) {
  const compact = {
    u: state.userId,
    e: state.exp,
    ...(state.returnTo === 'owevia://connect/yahoo' ? {} : { r: state.returnTo }),
  };
  const payload = b64url(encoder.encode(JSON.stringify(compact)));
  const key = await hmacKey();
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
  return `${payload}.${b64url(signature)}`;
}

export async function readOAuthState(raw: string): Promise<OAuthState> {
  const [payload, signature] = raw.split('.');
  if (!payload || !signature) throw new Error('Mailbox connection state is invalid.');
  const key = await hmacKey();
  const valid = await crypto.subtle.verify('HMAC', key, b64urlDecode(signature), encoder.encode(payload));
  if (!valid) throw new Error('Mailbox connection state is invalid.');
  const decoded = JSON.parse(new TextDecoder().decode(b64urlDecode(payload))) as OAuthState & {
    u?: string;
    e?: number;
    r?: string;
  };
  const state: OAuthState = decoded.userId
    ? decoded
    : {
        userId: decoded.u ?? '',
        returnTo: decoded.r || 'owevia://connect/yahoo',
        clientId: yahooClientIdFromEnv(),
        exp: decoded.e ?? 0,
      };
  if (!state.userId || !state.returnTo) throw new Error('Mailbox connection state is incomplete.');
  if (!state.clientId) state.clientId = yahooClientIdFromEnv();
  if (!isAllowedReturnTo(state.returnTo)) throw new Error('Mailbox return URL is not allowed.');
  if (state.exp < Date.now()) throw new Error('Mailbox connection expired. Try connecting again.');
  return state;
}

function yahooClientIdFromEnv() {
  return Deno.env.get('YAHOO_OAUTH_CLIENT_ID') ?? '';
}

export function googleCallbackUrl() {
  const base = Deno.env.get('SUPABASE_URL')?.replace(/\/$/, '');
  if (!base) throw new Error('SUPABASE_URL is not set on the server.');
  return `${base}/functions/v1/gmail-oauth-callback`;
}

export function microsoftCallbackUrl() {
  const base = Deno.env.get('SUPABASE_URL')?.replace(/\/$/, '');
  if (!base) throw new Error('SUPABASE_URL is not set on the server.');
  return `${base}/functions/v1/outlook-oauth-callback`;
}

export function yahooCallbackUrl() {
  const base = Deno.env.get('SUPABASE_URL')?.replace(/\/$/, '');
  if (!base) throw new Error('SUPABASE_URL is not set on the server.');
  return `${base}/functions/v1/yahoo-oauth-callback`;
}

export function appendQuery(url: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  const join = url.includes('?') ? '&' : '?';
  return `${url}${join}${query}`;
}
