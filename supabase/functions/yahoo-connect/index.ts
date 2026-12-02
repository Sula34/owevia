import { corsHeaders, json } from '../_shared/http.ts';
import { isAllowedReturnTo, signYahooOAuthState, yahooCallbackUrl } from '../_shared/oauth-state.ts';
import { requireUser } from '../_shared/supabase.ts';
import { yahooAuthorizeUrl, yahooClientId, yahooClientSecret } from '../_shared/yahoo.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as { returnTo?: string };
    const returnTo = body.returnTo?.trim() ?? '';
    if (!isAllowedReturnTo(returnTo)) {
      return json({ error: 'Yahoo return URL is not allowed.' }, 400);
    }

    const clientId = yahooClientId();
    if (!clientId) {
      return json({ error: 'Yahoo is not configured yet. Add YAHOO_OAUTH_CLIENT_ID to Edge Function secrets.' }, 500);
    }
    if (!yahooClientSecret()) {
      return json({ error: 'Yahoo is not configured yet. Add YAHOO_OAUTH_CLIENT_SECRET to Edge Function secrets.' }, 500);
    }

    const redirectUri = yahooCallbackUrl();
    const state = await signYahooOAuthState({
      userId: user.id,
      returnTo,
      clientId,
      exp: Date.now() + 10 * 60 * 1000,
    });

    return json({
      authorizationUrl: yahooAuthorizeUrl({ clientId, redirectUri, state }),
      redirectUri,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Yahoo connect failed.' }, 400);
  }
});
