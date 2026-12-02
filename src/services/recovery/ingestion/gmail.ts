import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

import { googleAuthConfig } from '@/lib/auth';
import { invokeFunction } from '@/lib/functions';

WebBrowser.maybeCompleteAuthSession();

export const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'] as const;

export function isGmailOAuthConfigured() {
  return Boolean(googleAuthConfig.webClientId || googleAuthConfig.iosClientId);
}

export function gmailRedirectUri() {
  return AuthSession.makeRedirectUri({
    scheme: 'owevia',
    path: 'connect/gmail',
  });
}

function paramsFromUrl(url: string) {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const fromHash = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
  const fromQuery =
    queryIndex >= 0 ? url.slice(queryIndex + 1, hashIndex >= 0 ? hashIndex : undefined) : '';
  return Object.fromEntries(new URLSearchParams([fromQuery, fromHash].filter(Boolean).join('&')));
}

export async function connectGmailAccount() {
  if (!isGmailOAuthConfigured()) {
    throw new Error(
      'Gmail is not configured. Add the Google Web client ID, enable the Gmail API, and add gmail.readonly.',
    );
  }

  const returnTo = gmailRedirectUri();
  const started = await invokeFunction<{ authorizationUrl: string }>('gmail-connect', {
    returnTo,
    webClientId: googleAuthConfig.webClientId,
  });

  const result = await WebBrowser.openAuthSessionAsync(started.authorizationUrl, returnTo);
  if (result.type === 'cancel' || result.type === 'dismiss') {
    throw new Error(
      'Gmail connection was cancelled. If Google showed “hasn’t verified this app,” tap Advanced, then Go to cjyvdfrpbvqelfdimwui.supabase.co (unsafe). Back to safety cancels connect.',
    );
  }
  if (result.type !== 'success' || !('url' in result) || !result.url) {
    throw new Error('Google did not complete Gmail access.');
  }

  const params = paramsFromUrl(result.url);
  if (params.error) {
    throw new Error(String(params.error).replace(/\+/g, ' '));
  }
  if (!params.email && !params.dataSourceId) {
    throw new Error('Gmail connection did not finish. Try again.');
  }

  return { dataSourceId: String(params.dataSourceId ?? ''), email: String(params.email ?? '') };
}
