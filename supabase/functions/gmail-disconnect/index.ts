import { corsHeaders, json } from '../_shared/http.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const admin = serviceClient();
    const body = (await req.json().catch(() => ({}))) as { provider?: string };
    const provider = body.provider === 'outlook' ? 'outlook' : body.provider === 'yahoo' ? 'yahoo' : 'gmail';
    const { data: sources } = await admin
      .from('data_sources')
      .select('id')
      .eq('user_id', user.id)
      .eq('provider', provider);

    for (const source of sources ?? []) {
      const { data: tokens } = await admin
        .from('gmail_token_vault')
        .select('refresh_token, access_token')
        .eq('data_source_id', source.id)
        .maybeSingle();
      const token = tokens?.refresh_token || tokens?.access_token;
      if (token && provider === 'gmail') {
        await fetch('https://oauth2.googleapis.com/revoke', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ token }),
        }).catch(() => undefined);
      }
      await admin.from('gmail_token_vault').delete().eq('data_source_id', source.id);
      await admin
        .from('data_sources')
        .update({ status: 'disconnected', last_error: null })
        .eq('id', source.id);
    }

    await admin.from('activity_events').insert({
      user_id: user.id,
      title: `${provider === 'outlook' ? 'Outlook' : provider === 'yahoo' ? 'Yahoo Mail' : 'Gmail'} disconnected. Future scans are stopped.`,
    });

    return json({ disconnected: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Could not disconnect Gmail.' }, 400);
  }
});
