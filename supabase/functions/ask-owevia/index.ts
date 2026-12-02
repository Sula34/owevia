import { answerFromRecords, shouldFallbackToRecords } from '../_shared/assistant-records.ts';
import { corsHeaders, json } from '../_shared/http.ts';
import { loadUserPlan, PLAN_LIMITS } from '../_shared/plan.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as { question?: string; action?: string };
    const admin = serviceClient();

    if (body.action === 'clear') {
      await admin.from('assistant_messages').delete().eq('user_id', user.id);
      return json({ cleared: true });
    }

    const question = body.question?.trim() ?? '';
    if (question.length < 3) return json({ error: 'Ask a question about your OWEVIA data.' }, 400);
    if (question.length > 800) return json({ error: 'Keep the question under 800 characters.' }, 400);

    const plan = await loadUserPlan(admin, user.id);
    const limit = PLAN_LIMITS[plan].chatPerDay;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await admin
      .from('assistant_messages')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('role', 'user')
      .gte('created_at', since);
    if ((count ?? 0) >= limit) {
      return json({ error: `Ask OWEVIA is limited to ${limit} questions per day on your current plan.` }, 429);
    }

    const [{ data: opportunities }, { data: sources }] = await Promise.all([
      admin
        .from('opportunities')
        .select('id, kind, status, title, merchant_name, potential_amount, explanation, why_it_matters, found_at')
        .eq('user_id', user.id)
        .order('found_at', { ascending: false })
        .limit(20),
      admin.from('data_sources').select('provider, account_email, status, last_synced_at').eq('user_id', user.id),
    ]);

    const context = {
      gmail: (sources ?? []).filter((row) => row.provider === 'gmail'),
      opportunities: (opportunities ?? []).map((row) => ({
        id: row.id,
        kind: row.kind,
        status: row.status,
        title: row.title,
        merchant: row.merchant_name,
        amount: row.potential_amount,
        explanation: row.explanation,
        why: row.why_it_matters,
        foundAt: row.found_at,
      })),
    };

    await admin.from('assistant_messages').insert({ user_id: user.id, role: 'user', content: question });

    const respondRecords = async (aiOffline: boolean) => {
      const answer = answerFromRecords(context, question, aiOffline);
      await admin.from('assistant_messages').insert({ user_id: user.id, role: 'assistant', content: answer });
      return json({ answer, source: 'records' as const });
    };

    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      return await respondRecords(false);
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0,
        max_tokens: 500,
        store: false,
        messages: [
          {
            role: 'system',
            content:
              'You are OWEVIA, a money-recovery assistant. Answer only from the JSON context. Never invent merchants, amounts, emails, refunds, or accounts. If the context is missing the answer, say you do not have enough information from the connected accounts. Do not give legal advice. Suggest verifying with the merchant when uncertain.',
          },
          {
            role: 'user',
            content: `Context:\n${JSON.stringify(context)}\n\nQuestion:\n${question}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      if (await shouldFallbackToRecords(response)) {
        return await respondRecords(true);
      }
      const message = await response.text();
      throw new Error(message.slice(0, 180) || 'The AI assistant is unavailable right now.');
    }

    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const answer = payload.choices?.[0]?.message?.content?.trim();
    if (!answer) return await respondRecords(true);

    await admin.from('assistant_messages').insert({ user_id: user.id, role: 'assistant', content: answer });
    return json({ answer, source: 'ai' });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Ask OWEVIA failed.' }, 400);
  }
});
