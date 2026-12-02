type GmailSource = {
  account_email: string;
  status: string;
  last_synced_at: string | null;
};

type OpportunityRow = {
  id: string;
  kind: string;
  status: string;
  title: string;
  merchant: string;
  amount: number | string | null;
  explanation: string;
  why: string;
  foundAt: string;
};

type AskContext = {
  gmail: GmailSource[];
  opportunities: OpportunityRow[];
};

function formatAmount(value: number | string | null) {
  if (value == null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return `$${num.toFixed(2)}`;
}

function largest(opportunities: OpportunityRow[]) {
  return [...opportunities].sort((a, b) => Number(b.amount ?? 0) - Number(a.amount ?? 0))[0];
}

function normalizeQuestion(question: string) {
  return question.toLowerCase().replace(/[^\w\s$]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function answerFromRecords(context: AskContext, question: string, aiOffline = false): string {
  const q = normalizeQuestion(question);
  const connected = context.gmail.filter((row) => row.status !== 'disconnected');
  const open = context.opportunities.filter(
    (row) => row.status !== 'recovered' && row.status !== 'not_eligible' && row.status !== 'dismissed',
  );
  const prefix = aiOffline
    ? 'AI is offline on the server right now, so this answer uses only your stored OWEVIA records.\n\n'
    : '';

  if (connected.length === 0) {
    return `${prefix}I do not have enough information from your connected accounts to answer that. Connect Gmail and run Find My Money first.`;
  }

  if (open.length === 0) {
    const synced = connected.some((row) => row.last_synced_at);
    if (!synced) {
      return `${prefix}Gmail is connected for ${connected.map((row) => row.account_email).join(', ')}, but no scan has completed yet. Run Find My Money from Home, then ask again.`;
    }
    return `${prefix}Your authorized Gmail data is connected, but OWEVIA has not stored any open opportunities yet. That may mean no supported evidence was found.`;
  }

  if (q.includes('what did you find') || q.includes('what have you found') || q.includes('what do you find')) {
    const lines = open.slice(0, 5).map((row) => {
      const amount = formatAmount(row.amount);
      return `• ${row.merchant}: ${row.title}${amount ? ` (${amount})` : ''} — ${row.status}`;
    });
    return `${prefix}Based on your stored OWEVIA data, I see ${open.length} open ${open.length === 1 ? 'opportunity' : 'opportunities'}:\n${lines.join('\n')}\n\nOpen Recoveries for full evidence. I am not inventing any amounts beyond what is stored.`;
  }

  if (q.includes('largest') || q.includes('biggest') || q.includes('most money')) {
    const top = largest(open);
    if (!top) return `${prefix}I do not have a stored opportunity large enough to compare.`;
    const amount = formatAmount(top.amount);
    return `${prefix}The largest stored opportunity by amount is ${top.merchant}: ${top.title}${amount ? ` (${amount})` : ''}. Status: ${top.status}. ${top.explanation}`;
  }

  if (q.includes('what should i do') || q.includes('next step') || q.includes('what do i do')) {
    const attention = open.find((row) => row.status === 'action_ready' || row.status === 'waiting');
    const target = attention ?? open[0];
    if (!target) return `${prefix}I do not have a next step from stored data.`;
    if (target.status === 'action_ready' || target.status === 'waiting') {
      return `${prefix}Next: open ${target.merchant} (${target.title}) in Recoveries, review the evidence, and follow up with the merchant yourself. OWEVIA does not submit claims for you.`;
    }
    if (target.status === 'found' || target.status === 'reviewed') {
      return `${prefix}Next: review ${target.merchant} (${target.title}), then prepare a request if the evidence looks valid. Verify eligibility with the merchant before acting.`;
    }
    return `${prefix}Next: review ${target.merchant} (${target.title}) in Recoveries and confirm it applies to you.`;
  }

  if (q.includes('write') && (q.includes('request') || q.includes('message') || q.includes('email'))) {
    const target = largest(open) ?? open[0];
    if (!target) return `${prefix}I do not have enough stored evidence to draft a request.`;
    return `${prefix}Draft based on stored evidence only (review before sending):\n\nHello ${target.merchant},\n\nI am writing about ${target.title.toLowerCase()}. ${target.explanation}\n\nCould you please confirm whether I qualify for a return, refund, or price adjustment under your current policy?\n\nThank you.`;
  }

  if (q.includes('gmail') || q.includes('connected')) {
    const emails = connected.map((row) => `${row.account_email} (${row.status})`).join(', ');
    return `${prefix}Connected Gmail: ${emails}. Last sync times are in your account data. I cannot read mail directly in this mode — only stored results.`;
  }

  const summary = open
    .slice(0, 3)
    .map((row) => `${row.merchant}: ${row.title}`)
    .join('; ');
  return `${prefix}I have ${open.length} stored open ${open.length === 1 ? 'opportunity' : 'opportunities'} from your authorized data (${summary}${open.length > 3 ? '; …' : ''}). Ask something specific like "What did you find?" or "Which opportunity is largest?"`;
}

export async function shouldFallbackToRecords(response: Response) {
  if (!response.ok) return true;
  return false;
}
