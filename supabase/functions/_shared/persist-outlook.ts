import { loadUserPlan, PLAN_LIMITS } from './plan.ts';
import { serviceClient } from './supabase.ts';
import { hasOutlookMailScope, outlookAccountEmail, OUTLOOK_SCOPE_STRING } from './outlook.ts';
import type { TokenResponse } from './gmail.ts';

export async function persistOutlookConnection(input: {
  userId: string;
  tokens: TokenResponse;
  clientId: string;
}) {
  if (!input.tokens.refresh_token) {
    throw new Error(
      'Microsoft did not return a refresh token. Connect Outlook again and approve Mail.Read and staying signed in.',
    );
  }
  if (input.tokens.scope && !hasOutlookMailScope(input.tokens.scope)) {
    throw new Error(
      'Outlook was connected without Mail.Read. Reconnect and allow OWEVIA to read your mail. OWEVIA cannot send or delete mail.',
    );
  }

  const email = await outlookAccountEmail(input.tokens.access_token);
  const admin = serviceClient();
  const expiresAt = input.tokens.expires_in
    ? new Date(Date.now() + input.tokens.expires_in * 1000).toISOString()
    : null;

  const { data: existingSources } = await admin
    .from('data_sources')
    .select('id, account_email, status, provider')
    .eq('user_id', input.userId);
  const alreadyThisEmail = (existingSources ?? []).some(
    (row) => row.provider === 'outlook' && row.account_email === email,
  );
  if (!alreadyThisEmail) {
    const plan = await loadUserPlan(admin, input.userId);
    const maxMailboxes = PLAN_LIMITS[plan].maxMailboxes;
    const activeCount = (existingSources ?? []).filter((row) => row.status !== 'disconnected').length;
    if (activeCount >= maxMailboxes) {
      throw new Error(
        plan === 'free'
          ? 'Free includes one mailbox. Disconnect Gmail or upgrade to Plus to add Outlook or Hotmail.'
          : `${plan === 'pro' ? 'Pro' : 'Plus'} includes up to ${maxMailboxes} mailboxes.`,
      );
    }
  }

  const { data: source, error: sourceError } = await admin
    .from('data_sources')
    .upsert(
      {
        user_id: input.userId,
        provider: 'outlook',
        account_email: email,
        status: 'connected',
        last_error: null,
      },
      { onConflict: 'user_id,provider,account_email' },
    )
    .select('id, account_email, status')
    .single();

  if (sourceError || !source) {
    throw new Error(sourceError?.message || 'Could not save the Outlook connection.');
  }

  const { error: tokenError } = await admin.from('gmail_token_vault').upsert({
    data_source_id: source.id,
    refresh_token: input.tokens.refresh_token,
    access_token: input.tokens.access_token,
    client_id: input.clientId,
    expires_at: expiresAt,
    scope: input.tokens.scope ?? OUTLOOK_SCOPE_STRING,
    updated_at: new Date().toISOString(),
  });
  if (tokenError) throw new Error(tokenError.message);

  await admin.from('activity_events').insert({
    user_id: input.userId,
    title: `Outlook connected (${email})`,
  });

  return { dataSourceId: source.id as string, email };
}
