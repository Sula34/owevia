import {
  amountsInText,
  detectOpportunities,
  draftRequestFromEvidence,
  extractFromMessage,
  validateExtractedAgainstSource,
  type ExtractedRecord,
} from '../_shared/engine.ts';
import { getGmailMessage, listRelevantMessageIds, refreshGoogleAccessToken, explainGmailApiError } from '../_shared/gmail.ts';
import { getOutlookMessage, listOutlookMessageIds, refreshMicrosoftAccessToken } from '../_shared/outlook.ts';
import { listYahooMessages, refreshYahooAccessToken } from '../_shared/yahoo.ts';
import { corsHeaders, json } from '../_shared/http.ts';
import { loadUserPlan, nextScanDate, PLAN_LIMITS } from '../_shared/plan.ts';
import { sendUserPush } from '../_shared/push.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

const GMAIL_QUERY_CLIENT_ID = () =>
  Deno.env.get('GOOGLE_OAUTH_CLIENT_ID') ?? Deno.env.get('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID') ?? '';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const admin = serviceClient();
  let jobId: string | null = null;
  let userId: string | null = null;

  try {
    const { user } = await requireUser(req);
    userId = user.id;
    const body = (await req.json().catch(() => ({}))) as { dataSourceId?: string };
    const { data: sources, error: sourceError } = await admin
      .from('data_sources')
      .select('id, account_email, status, provider, last_synced_at')
      .eq('user_id', user.id)
      .neq('status', 'disconnected')
      .order('created_at', { ascending: false });

    const source = body.dataSourceId
      ? sources?.find((item) => item.id === body.dataSourceId) ?? null
      : sources?.find((item) => !item.last_synced_at) ??
        sources?.find((item) => item.provider === 'outlook') ??
        sources?.[0] ??
        null;
    if (sourceError || !source) {
      return json({ error: 'Connect Gmail, Outlook, or Yahoo before scanning. OWEVIA has not accessed any mailbox yet.' }, 400);
    }
    const provider =
      source.provider === 'outlook' ? 'outlook' : source.provider === 'yahoo' ? 'yahoo' : 'gmail';

    const plan = await loadUserPlan(admin, user.id);
    const limits = PLAN_LIMITS[plan];
    if (limits.scanCooldownDays > 0) {
      const { data: lastComplete } = await admin
        .from('scan_jobs')
        .select('completed_at')
        .eq('user_id', user.id)
        .eq('data_source_id', source.id)
        .eq('status', 'complete')
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (lastComplete?.completed_at) {
        const next = nextScanDate(lastComplete.completed_at, limits.scanCooldownDays);
        if (Date.now() < next.getTime()) {
          const when = next.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
          return json(
            {
              error: `Free plan allows one Find My Money scan of this mailbox every ${limits.scanCooldownDays} days. Next scan is available ${when}. A newly connected Outlook or Hotmail mailbox can still be scanned. Upgrade to Plus for unlimited scans.`,
              nextScanAt: next.toISOString(),
            },
            429,
          );
        }
      }
    }

    const { data: job, error: jobError } = await admin
      .from('scan_jobs')
      .insert({
        user_id: user.id,
        data_source_id: source.id,
        status: 'queued',
        stage: 'Starting',
      })
      .select('id')
      .single();
    if (jobError || !job) return json({ error: jobError?.message || 'Could not start a scan job.' }, 500);
    jobId = job.id;

    await setJob(admin, job.id, {
      status: 'connecting',
      stage: 'Connecting to mailbox...',
    });
    await admin.from('data_sources').update({ status: 'syncing', last_error: null }).eq('id', source.id);

    const tokens = await loadTokens(admin, source.id, provider);
    const clientId =
      tokens.client_id ||
      (provider === 'outlook'
        ? Deno.env.get('MICROSOFT_OAUTH_CLIENT_ID') ?? ''
        : provider === 'yahoo'
          ? Deno.env.get('YAHOO_OAUTH_CLIENT_ID') ?? ''
          : GMAIL_QUERY_CLIENT_ID());
    if (!clientId) {
      throw new Error(
        provider === 'outlook'
          ? 'MICROSOFT_OAUTH_CLIENT_ID is not set on the server.'
          : provider === 'yahoo'
            ? 'YAHOO_OAUTH_CLIENT_ID is not set on the server.'
            : 'GOOGLE_OAUTH_CLIENT_ID is not set on the server.',
      );
    }

    const refreshed =
      provider === 'outlook'
        ? await refreshMicrosoftAccessToken({ refreshToken: tokens.refresh_token, clientId })
        : provider === 'yahoo'
          ? await refreshYahooAccessToken({ refreshToken: tokens.refresh_token, clientId })
          : await refreshGoogleAccessToken({ refreshToken: tokens.refresh_token, clientId });
    const accessToken = refreshed.access_token;
    await saveAccessToken(admin, source.id, accessToken, refreshed.expires_in);

    await setJob(admin, job.id, { status: 'reading', stage: 'Reading relevant messages...' });
    const listed =
      provider === 'outlook'
        ? await listOutlookMessageIds(accessToken, limits.maxMessages, limits.lookbackDays)
        : provider === 'yahoo'
          ? await listYahooMessages(accessToken, source.account_email, limits.maxMessages, limits.lookbackDays)
          : await listRelevantMessageIds(accessToken, limits.maxMessages, limits.lookbackDays);

    let examined = 0;
    for (const item of listed) {
      const { data: existing } = await admin
        .from('messages')
        .select('id')
        .eq('data_source_id', source.id)
        .eq('provider_message_id', item.id)
        .maybeSingle();
      if (existing) {
        examined += 1;
        continue;
      }

      const message =
        provider === 'yahoo'
          ? {
              id: item.id,
              threadId: 'threadId' in item ? String(item.threadId ?? item.id) : item.id,
              snippet: 'snippet' in item ? (item.snippet as string | null) : null,
              sentAt: 'sentAt' in item ? (item.sentAt as string | null) : null,
              fromAddress: 'fromAddress' in item ? (item.fromAddress as string | null) : null,
              subject: 'subject' in item ? (item.subject as string | null) : null,
              bodyText: 'bodyText' in item ? String(item.bodyText ?? '') : '',
            }
          : provider === 'outlook'
            ? await getOutlookMessage(accessToken, item.id)
            : await getGmailMessage(accessToken, item.id);
      examined += 1;
      const sourceText = [message.subject, message.snippet, message.bodyText].filter(Boolean).join('\n');
      let extracted = extractFromMessage({
        fromAddress: message.fromAddress,
        subject: message.subject,
        snippet: message.snippet,
        bodyText: message.bodyText,
        sentAt: message.sentAt,
      });
      if (extracted.confidence === 'unable' || extracted.confidence === 'low') {
        extracted = await maybeAiExtract(extracted, sourceText);
      }
      extracted = validateExtractedAgainstSource(extracted, sourceText);

      const { data: savedMessage, error: messageError } = await admin
        .from('messages')
        .insert({
          user_id: user.id,
          data_source_id: source.id,
          provider_message_id: message.id,
          thread_id: message.threadId,
          sent_at: message.sentAt,
          from_address: message.fromAddress,
          subject: message.subject,
          snippet: message.snippet,
          body_text: message.bodyText ? message.bodyText.slice(0, 4000) : null,
          classification: extracted.category,
        })
        .select('id')
        .single();
      if (messageError || !savedMessage) throw new Error(messageError?.message || 'Could not store a message.');

      const { error: purchaseError } = await admin.from('extracted_purchases').insert({
        user_id: user.id,
        message_id: savedMessage.id,
        merchant_name: extracted.merchantName,
        merchant_domain: extracted.merchantDomain,
        order_reference: extracted.orderReference,
        product_name: extracted.productName,
        purchase_amount: extracted.purchaseAmount,
        purchase_date: extracted.purchaseDate,
        category: extracted.category,
        confidence: extracted.confidence,
        extraction_source: extracted.extractionSource,
      });
      if (purchaseError) throw new Error(purchaseError.message);

      await setJob(admin, job.id, { messages_examined: examined, stage: 'Reading relevant messages...' });
    }

    await setJob(admin, job.id, { status: 'analyzing', stage: 'Analyzing purchase information...', messages_examined: examined });

    const { data: purchases, error: purchaseReadError } = await admin
      .from('extracted_purchases')
      .select(
        'id, message_id, merchant_name, merchant_domain, order_reference, product_name, purchase_amount, purchase_date, category, confidence, extraction_source',
      )
      .eq('user_id', user.id);
    if (purchaseReadError) throw new Error(purchaseReadError.message);

    await setJob(admin, job.id, { status: 'detecting', stage: 'Checking for opportunities...' });

    const detected = detectOpportunities(
      (purchases ?? []).map((row) => ({
        id: row.id,
        messageId: row.message_id,
        merchantName: row.merchant_name,
        merchantDomain: row.merchant_domain,
        orderReference: row.order_reference,
        productName: row.product_name,
        purchaseAmount: row.purchase_amount == null ? null : Number(row.purchase_amount),
        purchaseDate: row.purchase_date,
        category: row.category,
        confidence: row.confidence,
        extractionSource: row.extraction_source,
        sentAt: null,
        fromAddress: null,
        subject: null,
      })),
    );

    let created = 0;
    let topAmount: number | null = null;
    for (const item of detected) {
      const { data: existing } = await admin
        .from('opportunities')
        .select('id')
        .eq('user_id', user.id)
        .eq('fingerprint', item.fingerprint)
        .maybeSingle();
      if (existing) continue;

      const { data: inserted, error: insertError } = await admin
        .from('opportunities')
        .insert({
          user_id: user.id,
          kind: item.kind,
          status: 'found',
          title: item.title,
          explanation: item.explanation,
          why_it_matters: item.whyItMatters,
          potential_amount: item.potentialAmount,
          merchant_name: item.merchantName,
          merchant_domain: item.merchantDomain,
          evidence: item.evidence,
          source_purchase_ids: item.sourcePurchaseIds,
          draft_request: draftRequestFromEvidence({
            merchantName: item.merchantName,
            productName: item.evidence.productName,
            purchaseDate: item.evidence.purchaseDate,
            orderReference: item.evidence.orderReference,
            purchaseAmount: item.evidence.purchaseAmount,
            currentAmount: item.evidence.currentAmount,
          }),
          fingerprint: item.fingerprint,
        })
        .select('id')
        .single();
      if (insertError) throw new Error(insertError.message);
      created += 1;
      if (item.potentialAmount != null) {
        topAmount = topAmount == null ? item.potentialAmount : Math.max(topAmount, item.potentialAmount);
      }
      await admin.from('activity_events').insert({
        user_id: user.id,
        opportunity_id: inserted?.id,
        title: `Potential ${item.title.toLowerCase()} detected for ${item.merchantName}`,
      });
    }

    await admin
      .from('data_sources')
      .update({ status: 'connected', last_synced_at: new Date().toISOString(), last_error: null })
      .eq('id', source.id);

    const messageWord = examined === 1 ? 'message' : 'messages';
    const foundWord = created === 1 ? 'opportunity' : 'opportunities';
    await admin.from('activity_events').insert({
      user_id: user.id,
      title:
        created > 0
          ? `Scan complete: checked ${examined} ${messageWord}, found ${created} ${foundWord}`
          : `Scan complete: checked ${examined} ${messageWord}, no opportunities found`,
    });

    await setJob(admin, job.id, {
      status: 'complete',
      stage: 'Scan complete',
      messages_examined: examined,
      opportunities_created: created,
      completed_at: new Date().toISOString(),
    });

    if (created > 0) {
      await sendUserPush(admin, user.id, 'recovery', {
        amount: topAmount,
        count: created,
      });
    }

    return json({
      jobId: job.id,
      messagesExamined: examined,
      opportunitiesCreated: created,
    });
  } catch (error) {
    const message = explainGmailApiError(error instanceof Error ? error.message : 'Mailbox scan failed.');
    if (jobId) {
      await setJob(admin, jobId, {
        status: 'failed',
        stage: 'Scan failed',
        error: message,
        completed_at: new Date().toISOString(),
      });
    }
    if (userId) {
      await admin.from('data_sources').update({ status: 'error', last_error: message }).eq('user_id', userId).neq('status', 'disconnected');
      await admin.from('activity_events').insert({
        user_id: userId,
        title: `Scan failed: ${message.slice(0, 140)}`,
      });
    }
    return json({ error: message }, 400);
  }
});

async function setJob(
  admin: ReturnType<typeof serviceClient>,
  id: string,
  patch: Record<string, unknown>,
) {
  await admin.from('scan_jobs').update(patch).eq('id', id);
}

async function loadTokens(
  admin: ReturnType<typeof serviceClient>,
  dataSourceId: string,
  provider: 'gmail' | 'outlook' | 'yahoo',
) {
  const { data: row, error } = await admin
    .from('gmail_token_vault')
    .select('refresh_token, access_token, expires_at, client_id')
    .eq('data_source_id', dataSourceId)
    .maybeSingle();
  if (error || !row?.refresh_token) {
    throw new Error(
      provider === 'outlook'
        ? 'No Outlook refresh token is stored. Connect Outlook again.'
        : provider === 'yahoo'
          ? 'No Yahoo refresh token is stored. Connect Yahoo Mail again.'
          : 'No Gmail refresh token is stored for this account. Connect Gmail again.',
    );
  }
  return row as { refresh_token: string; access_token?: string; expires_at?: string; client_id?: string };
}

async function saveAccessToken(
  admin: ReturnType<typeof serviceClient>,
  dataSourceId: string,
  accessToken: string,
  expiresIn?: number,
) {
  const patch = {
    access_token: accessToken,
    expires_at: expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
  await admin.from('gmail_token_vault').update(patch).eq('data_source_id', dataSourceId);
}

async function maybeAiExtract(extracted: ExtractedRecord, sourceText: string): Promise<ExtractedRecord> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return extracted;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0,
        store: false,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Extract purchase facts only if they appear in the email. Never invent amounts, merchants, dates, or order numbers. If unsure, use null. category must be order, refund, subscription, credit, warranty, or unknown.',
          },
          {
            role: 'user',
            content: sourceText.slice(0, 12_000),
          },
        ],
      }),
    });
    if (!response.ok) return extracted;
    const json = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{}') as Partial<ExtractedRecord>;
    const merged: ExtractedRecord = {
      ...extracted,
      merchantName: parsed.merchantName ?? extracted.merchantName,
      orderReference: parsed.orderReference ?? extracted.orderReference,
      productName: parsed.productName ?? extracted.productName,
      purchaseAmount: parsed.purchaseAmount ?? extracted.purchaseAmount,
      purchaseDate: parsed.purchaseDate ?? extracted.purchaseDate,
      category: parsed.category ?? extracted.category,
      extractionSource: 'ai',
      confidence: extracted.confidence,
    };
    if (merged.purchaseAmount != null && !amountsInText(sourceText).includes(merged.purchaseAmount)) {
      merged.purchaseAmount = extracted.purchaseAmount;
    }
    return merged;
  } catch {
    return extracted;
  }
}
