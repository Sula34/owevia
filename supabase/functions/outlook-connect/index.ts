import { corsHeaders, json } from '../_shared/http.ts';
import { isAllowedReturnTo, microsoftCallbackUrl, signOAuthState } from '../_shared/oauth-state.ts';
import { microsoftAuthorizeUrl, microsoftClientId, microsoftClientSecret } from '../_shared/outlook.ts';
import { requireUser } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as { returnTo?: string };
    const returnTo = body.returnTo?.trim() ?? '';
    if (!isAllowedReturnTo(returnTo)) {
      return json({ error: 'Outlook return URL is not allowed.' }, 400);
    }

    const clientId = microsoftClientId();
    if (!clientId) {
      return json(
        { error: 'Outlook is not configured yet. Add MICROSOFT_OAUTH_CLIENT_ID to Edge Function secrets.' },
        500,
      );
    }
    if (!microsoftClientSecret()) {
      return json(
        { error: 'Outlook is not configured yet. Add MICROSOFT_OAUTH_CLIENT_SECRET to Edge Function secrets.' },
        500,
      );
    }

    const redirectUri = microsoftCallbackUrl();
    const state = await signOAuthState({
      userId: user.id,
      returnTo,
      clientId,
      exp: Date.now() + 10 * 60 * 1000,
    });

    return json({
      authorizationUrl: microsoftAuthorizeUrl({ clientId, redirectUri, state }),
      redirectUri,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Outlook connect failed.' }, 400);
  }
});
