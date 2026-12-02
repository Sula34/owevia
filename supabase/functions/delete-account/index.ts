import { corsHeaders, json } from '../_shared/http.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as { confirm?: string };
    if (body.confirm !== 'DELETE') {
      return json({ error: 'Type DELETE to confirm account deletion.' }, 400);
    }

    const admin = serviceClient();
    const { data: sources } = await admin.from('data_sources').select('id').eq('user_id', user.id);
    for (const source of sources ?? []) {
      const { data: tokens } = await admin
        .from('gmail_token_vault')
        .select('refresh_token, access_token')
        .eq('data_source_id', source.id)
        .maybeSingle();
      const token = tokens?.refresh_token || tokens?.access_token;
      if (token) {
        await fetch('https://oauth2.googleapis.com/revoke', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ token }),
        }).catch(() => undefined);
      }
    }

    await admin.from('assistant_messages').delete().eq('user_id', user.id);
    await admin.from('activity_events').delete().eq('user_id', user.id);
    await admin.from('opportunities').delete().eq('user_id', user.id);
    await admin.from('extracted_purchases').delete().eq('user_id', user.id);
    await admin.from('messages').delete().eq('user_id', user.id);
    await admin.from('scan_jobs').delete().eq('user_id', user.id);
    await admin.from('push_tokens').delete().eq('user_id', user.id);
    await admin.from('gmail_token_vault').delete().in(
      'data_source_id',
      (sources ?? []).map((row) => row.id),
    );
    await admin.from('data_sources').delete().eq('user_id', user.id);
    await admin.from('user_plans').delete().eq('user_id', user.id);

    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new Error(error.message);

    return json({ deleted: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Could not delete the account.' }, 400);
  }
});
