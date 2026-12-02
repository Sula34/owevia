import { gmailAccountEmail, hasGmailReadonlyScope, GMAIL_MISSING_SCOPE_MESSAGE, GMAIL_READONLY_SCOPE, type TokenResponse } from './gmail.ts';
import { loadUserPlan, PLAN_LIMITS } from './plan.ts';
import { serviceClient } from './supabase.ts';

export async function persistGmailConnection(input: {
  userId: string;
  tokens: TokenResponse;
  clientId: string;
}) {
  if (!input.tokens.refresh_token) {
    throw new Error(
      'Google did not return a refresh token. Disconnect OWEVIA in your Google account permissions, then connect Gmail again and approve access.',
    );
  }

  if (input.tokens.scope && !hasGmailReadonlyScope(input.tokens.scope)) {
    throw new Error(GMAIL_MISSING_SCOPE_MESSAGE);
  }

  const email = await gmailAccountEmail(input.tokens.access_token);
  const admin = serviceClient();
  const expiresAt = input.tokens.expires_in
    ? new Date(Date.now() + input.tokens.expires_in * 1000).toISOString()
    : null;

  const { data: existingSources } = await admin
    .from('data_sources')
    .select('id, account_email, status')
    .eq('user_id', input.userId)
    .eq('provider', 'gmail');
  const alreadyThisEmail = (existingSources ?? []).some((row) => row.account_email === email);
  if (!alreadyThisEmail) {
    const plan = await loadUserPlan(admin, input.userId);
    const maxMailboxes = PLAN_LIMITS[plan].maxMailboxes;
    const activeCount = (existingSources ?? []).filter((row) => row.status !== 'disconnected').length;
    if (activeCount >= maxMailboxes) {
      throw new Error(
        plan === 'free'
          ? 'Free includes one Gmail account. Upgrade to OWEVIA Plus to add another mailbox.'
          : `${plan === 'pro' ? 'Pro' : 'Plus'} includes up to ${maxMailboxes} Gmail accounts.`,
      );
    }
  }

  const { data: source, error: sourceError } = await admin
    .from('data_sources')
    .upsert(
      {
        user_id: input.userId,
        provider: 'gmail',
        account_email: email,
        status: 'connected',
        last_error: null,
      },
      { onConflict: 'user_id,provider,account_email' },
    )
    .select('id, account_email, status')
    .single();

  if (sourceError || !source) {
    throw new Error(sourceError?.message || 'Could not save the Gmail connection.');
  }

  const { error: tokenError } = await admin.from('gmail_token_vault').upsert({
    data_source_id: source.id,
    refresh_token: input.tokens.refresh_token,
    access_token: input.tokens.access_token,
    client_id: input.clientId,
    expires_at: expiresAt,
    scope: input.tokens.scope ?? GMAIL_READONLY_SCOPE,
    updated_at: new Date().toISOString(),
  });
  if (tokenError) throw new Error(tokenError.message);

  await admin.from('activity_events').insert({
    user_id: input.userId,
    title: `Gmail connected (${email})`,
  });

  return { dataSourceId: source.id as string, email };
}
