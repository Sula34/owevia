import { amountsInText, draftRequestFromEvidence } from '../_shared/engine.ts';
import { corsHeaders, json } from '../_shared/http.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { user } = await requireUser(req);
    const body = (await req.json()) as { opportunityId?: string };
    if (!body.opportunityId) return json({ error: 'Missing opportunityId.' }, 400);

    const admin = serviceClient();
    const { data: opportunity, error } = await admin
      .from('opportunities')
      .select('*')
      .eq('id', body.opportunityId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (error || !opportunity) return json({ error: 'Opportunity not found.' }, 404);

    const evidence = opportunity.evidence as {
      merchantName?: string;
      productName?: string | null;
      purchaseDate?: string | null;
      orderReference?: string | null;
      purchaseAmount?: number | null;
      currentAmount?: number | null;
    };

    const template = draftRequestFromEvidence({
      merchantName: opportunity.merchant_name,
      productName: evidence.productName ?? null,
      purchaseDate: evidence.purchaseDate ?? null,
      orderReference: evidence.orderReference ?? null,
      purchaseAmount: evidence.purchaseAmount ?? null,
      currentAmount: evidence.currentAmount ?? null,
    });

    let draft = template;
    let source: 'template' | 'ai' = 'template';
    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (apiKey) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            temperature: 0.2,
            store: false,
            messages: [
              {
                role: 'system',
                content:
                  'Write a short polite customer request using ONLY the supplied evidence. Do not invent amounts, dates, order numbers, or eligibility. Do not claim the customer is owed money.',
              },
              { role: 'user', content: JSON.stringify({ evidence, template }) },
            ],
          }),
        });
        if (response.ok) {
          const jsonBody = (await response.json()) as { choices?: { message?: { content?: string } }[] };
          const candidate = jsonBody.choices?.[0]?.message?.content?.trim();
          if (candidate) {
            const invented = amountsInText(candidate).some((amount) => !amountsInText(template).includes(amount));
            if (!invented) {
              draft = candidate;
              source = 'ai';
            }
          }
        }
      } catch {
        draft = template;
        source = 'template';
      }
    }

    const { error: updateError } = await admin
      .from('opportunities')
      .update({
        draft_request: draft,
        status: opportunity.status === 'found' || opportunity.status === 'reviewed' ? 'action_ready' : opportunity.status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', opportunity.id)
      .eq('user_id', user.id);
    if (updateError) return json({ error: updateError.message }, 500);

    await admin.from('activity_events').insert({
      user_id: user.id,
      opportunity_id: opportunity.id,
      title: `Recovery request prepared for ${opportunity.merchant_name}`,
    });

    return json({ draft, source });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not prepare the request.';
    return json({ error: message }, 400);
  }
});
