import * as AppleAuthentication from 'expo-apple-authentication';
import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';

import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { AuthProvider, User } from '@/types/session';

WebBrowser.maybeCompleteAuthSession();

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export const googleAuthConfig = {
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
};

export function isGoogleConfigured() {
  return isSupabaseConfigured();
}

export async function isAppleAuthAvailable() {
  if (Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

export function providerLabel(provider: AuthProvider) {
  if (provider === 'apple') return 'Apple';
  if (provider === 'google') return 'Google';
  return 'Email';
}

export function userFromSupabase(user: SupabaseAuthUser): User {
  const meta = user.user_metadata ?? {};
  const provider: AuthProvider =
    user.app_metadata?.provider === 'apple'
      ? 'apple'
      : user.app_metadata?.provider === 'google'
        ? 'google'
        : 'email';
  const name =
    (typeof meta.first_name === 'string' && meta.first_name) ||
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    user.email?.split('@')[0] ||
    'OWEVIA member';

  return {
    id: user.id,
    name: String(name).trim(),
    email: (user.email ?? '').toLowerCase(),
    provider,
  };
}

function messageFromSupabase(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes('supabase_not_configured')) {
    return __DEV__
      ? 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart Expo.'
      : 'This TestFlight build is missing production configuration. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to EAS production environment variables, then create a new iOS build.';
  }
  if (lower.includes('invalid login')) return 'Email or password is incorrect.';
  if (lower.includes('email not confirmed')) return 'Confirm your email, then try logging in.';
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Log in instead.';
  }
  if (lower.includes('password')) return message;
  if (
    lower.includes('access_denied') ||
    lower.includes('verification process') ||
    lower.includes('developer-approved testers') ||
    lower.includes('has not completed the google verification')
  ) {
    return 'Google is still in Testing. This Gmail is not on the approved tester list. Use Apple or email, or add this address as a test user in Google Cloud.';
  }
  return message || 'Unable to continue. Try again.';
}

function fromUnknown(error: unknown) {
  if (error instanceof AuthError) return error;
  const message = error instanceof Error ? error.message : '';
  return new AuthError(messageFromSupabase(message));
}

function getAuthRedirectUrl() {
  return AuthSession.makeRedirectUri({
    scheme: 'owevia',
    path: 'auth/login',
  });
}

function paramsFromAuthUrl(url: string) {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const fromHash = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
  const fromQuery =
    queryIndex >= 0 ? url.slice(queryIndex + 1, hashIndex >= 0 ? hashIndex : undefined) : '';
  return Object.fromEntries(new URLSearchParams([fromQuery, fromHash].filter(Boolean).join('&')));
}

async function sessionFromAuthUrl(url: string): Promise<User> {
  const params = paramsFromAuthUrl(url);
  const errorDescription = params.error_description || params.error;
  if (errorDescription) throw new AuthError(String(errorDescription).replace(/\+/g, ' '));

  const client = getSupabase();
  if (params.code) {
    const { data, error } = await client.auth.exchangeCodeForSession(String(params.code));
    if (error) throw new AuthError(messageFromSupabase(error.message));
    if (!data.user) throw new AuthError('Unable to continue with Google.');
    return userFromSupabase(data.user);
  }

  if (params.access_token) {
    const { data, error } = await client.auth.setSession({
      access_token: String(params.access_token),
      refresh_token: String(params.refresh_token ?? ''),
    });
    if (error) throw new AuthError(messageFromSupabase(error.message));
    if (!data.user) throw new AuthError('Unable to continue with Google.');
    return userFromSupabase(data.user);
  }

  throw new AuthError('Google sign-in did not return a session. Try again.');
}

async function createNonce() {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function signInWithEmail(input: { email: string; password: string }): Promise<User> {
  try {
    const { data, error } = await getSupabase().auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    if (error) throw new AuthError(messageFromSupabase(error.message));
    if (!data.user) throw new AuthError('Unable to log in. Try again.');
    return userFromSupabase(data.user);
  } catch (error) {
    throw fromUnknown(error);
  }
}

export async function registerWithEmail(input: {
  firstName: string;
  email: string;
  password: string;
}): Promise<User> {
  try {
    const { data, error } = await getSupabase().auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          first_name: input.firstName.trim(),
          full_name: input.firstName.trim(),
        },
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) throw new AuthError(messageFromSupabase(error.message));
    if (!data.session || !data.user) {
      throw new AuthError('Check your email to confirm your account, then log in.');
    }
    return userFromSupabase(data.user);
  } catch (error) {
    throw fromUnknown(error);
  }
}

export async function requestPasswordReset(email: string) {
  try {
    const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: getAuthRedirectUrl(),
    });
    if (error) throw new AuthError(messageFromSupabase(error.message));
  } catch (error) {
    throw fromUnknown(error);
  }
}

export async function signInWithApple(): Promise<User> {
  try {
    const rawNonce = await createNonce();
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });

    if (!credential.identityToken) {
      throw new AuthError('Apple did not return a sign-in token. Try again on a device with Apple ID.');
    }

    const { data, error } = await getSupabase().auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      nonce: rawNonce,
    });
    if (error) throw new AuthError(messageFromSupabase(error.message));
    if (!data.user) throw new AuthError('Unable to continue with Apple.');

    const given = credential.fullName?.givenName ?? '';
    const family = credential.fullName?.familyName ?? '';
    const fullName = `${given} ${family}`.trim();
    if (fullName) {
      await getSupabase().auth.updateUser({
        data: { full_name: fullName, first_name: given || fullName },
      });
    }

    return userFromSupabase({
      ...data.user,
      user_metadata: {
        ...data.user.user_metadata,
        ...(fullName ? { full_name: fullName, first_name: given || fullName } : {}),
      },
    });
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
    if (code === 'ERR_REQUEST_CANCELED') throw error;
    throw fromUnknown(error);
  }
}

export async function signInWithGoogle(): Promise<User> {
  try {
    const redirectTo = getAuthRedirectUrl();
    const { data, error } = await getSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw new AuthError(messageFromSupabase(error.message));
    if (!data.url) throw new AuthError('Unable to start Google sign-in.');

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === 'cancel' || result.type === 'dismiss') {
      throw new AuthError('Google sign-in was cancelled.');
    }
    if (result.type !== 'success' || !('url' in result) || !result.url) {
      throw new AuthError('Google sign-in did not complete.');
    }
    return sessionFromAuthUrl(result.url);
  } catch (error) {
    throw fromUnknown(error);
  }
}
