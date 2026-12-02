import { appendQuery, readOAuthState, yahooCallbackUrl } from '../_shared/oauth-state.ts';
import { persistYahooConnection } from '../_shared/persist-yahoo.ts';
import { exchangeYahooCode } from '../_shared/yahoo.ts';

function html(returnTo: string, message: string) {
  const safeHref = returnTo.replace(/"/g, '');
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="refresh" content="0;url=${safeHref}" />
    <title>OWEVIA</title>
  </head>
  <body style="font-family: -apple-system, sans-serif; padding: 32px;">
    <p>${message}</p>
    <p><a href="${safeHref}">Return to OWEVIA</a></p>
  </body>
</html>`;
}

function finish(returnTo: string, params: Record<string, string>, message: string) {
  const location = appendQuery(returnTo, params);
  return new Response(html(location, message), {
    status: 302,
    headers: {
      Location: location,
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}

Deno.serve(async (req) => {
  let returnTo = 'owevia://connect/yahoo';
  const url = new URL(req.url);

  try {
    const error = url.searchParams.get('error_description') || url.searchParams.get('error');
    const stateRaw = url.searchParams.get('state') ?? '';
    const code = url.searchParams.get('code') ?? '';
    if (stateRaw) {
      const state = await readOAuthState(stateRaw);
      returnTo = state.returnTo;
      if (error) return finish(returnTo, { error: String(error) }, 'Yahoo access was not granted.');
      if (!code) {
        return finish(returnTo, { error: 'Yahoo did not return an authorization code.' }, 'Yahoo connection failed.');
      }
      const tokens = await exchangeYahooCode({
        code,
        redirectUri: yahooCallbackUrl(),
        clientId: state.clientId,
      });
      const saved = await persistYahooConnection({
        userId: state.userId,
        tokens,
        clientId: state.clientId,
      });
      return finish(
        returnTo,
        { dataSourceId: saved.dataSourceId, email: saved.email },
        'Yahoo Mail is connected. You can return to OWEVIA.',
      );
    }
    if (error) return finish(returnTo, { error: String(error) }, 'Yahoo access was not granted.');
    return finish(returnTo, { error: 'Yahoo did not return an authorization code.' }, 'Yahoo connection failed.');
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : 'Yahoo connection failed.';
    return finish(returnTo, { error: message }, message);
  }
});
