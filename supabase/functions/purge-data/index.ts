import { corsHeaders, json } from '../_shared/http.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as { confirm?: string };
    if (body.confirm !== 'PURGE') {
      return json({ error: 'Confirm imported-data deletion.' }, 400);
    }

    const admin = serviceClient();
    await admin.from('assistant_messages').delete().eq('user_id', user.id);
    await admin.from('activity_events').delete().eq('user_id', user.id);
    await admin.from('opportunities').delete().eq('user_id', user.id);
    await admin.from('extracted_purchases').delete().eq('user_id', user.id);
    await admin.from('messages').delete().eq('user_id', user.id);
    await admin.from('scan_jobs').delete().eq('user_id', user.id);
    await admin.from('activity_events').insert({
      user_id: user.id,
      title: 'Imported Gmail data was deleted. Connected accounts were left in place.',
    });

    return json({ purged: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Could not delete imported data.' }, 400);
  }
});
