import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

import { invokeFunction } from '@/lib/functions';

WebBrowser.maybeCompleteAuthSession();

export function yahooRedirectUri() {
  return AuthSession.makeRedirectUri({
    scheme: 'owevia',
    path: 'connect/yahoo',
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

export async function connectYahooAccount() {
  const returnTo = yahooRedirectUri();
  const started = await invokeFunction<{ authorizationUrl: string }>('yahoo-connect', { returnTo });
  const result = await WebBrowser.openAuthSessionAsync(started.authorizationUrl, returnTo, {
    preferEphemeralSession: true,
  });
  if (result.type === 'cancel' || result.type === 'dismiss') {
    throw new Error('Yahoo connection was cancelled.');
  }
  if (result.type !== 'success' || !('url' in result) || !result.url) {
    throw new Error('Yahoo did not complete mail access.');
  }
  const params = paramsFromUrl(result.url);
  if (params.error) throw new Error(String(params.error).replace(/\+/g, ' '));
  if (!params.email && !params.dataSourceId) {
    throw new Error('Yahoo connection did not finish. Try again.');
  }
  return { dataSourceId: String(params.dataSourceId ?? ''), email: String(params.email ?? '') };
}
