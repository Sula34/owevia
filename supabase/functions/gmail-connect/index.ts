import { corsHeaders, json } from '../_shared/http.ts';
import { googleCallbackUrl, isAllowedReturnTo, signOAuthState } from '../_shared/oauth-state.ts';
import { requireUser } from '../_shared/supabase.ts';

const GMAIL_SCOPES = 'https://www.googleapis.com/auth/gmail.readonly';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as { returnTo?: string; webClientId?: string };
    const returnTo = body.returnTo?.trim() ?? '';
    if (!isAllowedReturnTo(returnTo)) {
      return json({ error: 'Gmail return URL is not allowed.' }, 400);
    }

    const clientId =
      Deno.env.get('GOOGLE_OAUTH_CLIENT_ID') ||
      body.webClientId ||
      Deno.env.get('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID') ||
      '';
    if (!clientId) {
      return json(
        { error: 'Set GOOGLE_OAUTH_CLIENT_ID (Web client) on Edge Function secrets, then try again.' },
        500,
      );
    }
    if (!Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET')) {
      return json(
        { error: 'Set GOOGLE_OAUTH_CLIENT_SECRET (Web client secret) on Edge Function secrets, then try again.' },
        500,
      );
    }

    const redirectUri = googleCallbackUrl();
    const state = await signOAuthState({
      userId: user.id,
      returnTo,
      clientId,
      exp: Date.now() + 10 * 60 * 1000,
    });

    const authorizationUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: GMAIL_SCOPES,
      access_type: 'offline',
      prompt: 'consent select_account',
      include_granted_scopes: 'false',
      state,
    }).toString()}`;

    return json({ authorizationUrl, redirectUri });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gmail connect failed.';
    return json({ error: message }, 400);
  }
});
