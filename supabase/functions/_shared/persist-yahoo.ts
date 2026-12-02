import type { TokenResponse } from './gmail.ts';
import { loadUserPlan, PLAN_LIMITS } from './plan.ts';
import { serviceClient } from './supabase.ts';
import { hasYahooMailScope, yahooAccountEmail, YAHOO_SCOPE_STRING } from './yahoo.ts';

export async function persistYahooConnection(input: {
  userId: string;
  tokens: TokenResponse;
  clientId: string;
}) {
  if (!input.tokens.refresh_token) {
    throw new Error('Yahoo did not return a refresh token. Connect Yahoo Mail again and approve mail read.');
  }
  if (input.tokens.scope && !hasYahooMailScope(input.tokens.scope)) {
    throw new Error(
      'Yahoo signed in, but mail read is not approved for this app. Yahoo blocks mail-r until they grant Mail API access. Use Outlook, Hotmail, or Gmail to find refunds until Yahoo approves OWEVIA.',
    );
  }

  const email = await yahooAccountEmail(input.tokens.access_token);
  const admin = serviceClient();
  const expiresAt = input.tokens.expires_in
    ? new Date(Date.now() + input.tokens.expires_in * 1000).toISOString()
    : null;

  const { data: existingSources } = await admin
    .from('data_sources')
    .select('id, account_email, status, provider')
    .eq('user_id', input.userId);
  const alreadyThisEmail = (existingSources ?? []).some(
    (row) => row.provider === 'yahoo' && row.account_email === email,
  );
  if (!alreadyThisEmail) {
    const plan = await loadUserPlan(admin, input.userId);
    const maxMailboxes = PLAN_LIMITS[plan].maxMailboxes;
    const activeCount = (existingSources ?? []).filter((row) => row.status !== 'disconnected').length;
    if (activeCount >= maxMailboxes) {
      throw new Error(
        plan === 'free'
          ? 'Free includes one mailbox. Disconnect another mailbox or upgrade to Plus to add Yahoo Mail.'
          : `${plan === 'pro' ? 'Pro' : 'Plus'} includes up to ${maxMailboxes} mailboxes.`,
      );
    }
  }

  const { data: source, error: sourceError } = await admin
    .from('data_sources')
    .upsert(
      {
        user_id: input.userId,
        provider: 'yahoo',
        account_email: email,
        status: 'connected',
        last_error: null,
      },
      { onConflict: 'user_id,provider,account_email' },
    )
    .select('id, account_email, status')
    .single();

  if (sourceError || !source) {
    throw new Error(sourceError?.message || 'Could not save the Yahoo connection.');
  }

  const { error: tokenError } = await admin.from('gmail_token_vault').upsert({
    data_source_id: source.id,
    refresh_token: input.tokens.refresh_token,
    access_token: input.tokens.access_token,
    client_id: input.clientId,
    expires_at: expiresAt,
    scope: input.tokens.scope ?? YAHOO_SCOPE_STRING,
    updated_at: new Date().toISOString(),
  });
  if (tokenError) throw new Error(tokenError.message);

  await admin.from('activity_events').insert({
    user_id: input.userId,
    title: `Yahoo Mail connected (${email})`,
  });

  return { dataSourceId: source.id as string, email };
}
