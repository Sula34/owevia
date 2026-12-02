export const GMAIL_MISSING_SCOPE_MESSAGE =
  'Gmail was connected without mail read access. Open Connect Gmail, tap Reconnect, and allow OWEVIA to view your email messages. Do not uncheck that permission.';

export function explainGmailError(message: string | null | undefined) {
  if (!message) return 'The scan did not finish.';
  const lower = message.toLowerCase();
  if (
    lower.includes('mail read access') ||
    (lower.includes('insufficient') && (lower.includes('scope') || lower.includes('authentication')))
  ) {
    return GMAIL_MISSING_SCOPE_MESSAGE;
  }
  if (
    lower.includes('invalid_grant') ||
    lower.includes('invalid credentials') ||
    lower.includes('expired or revoked') ||
    lower.includes('unauthenticated')
  ) {
    if (lower.includes('outlook') || lower.includes('microsoft') || lower.includes('hotmail')) {
      return 'Outlook access expired or was revoked. Connect Outlook again.';
    }
    if (lower.includes('yahoo')) {
      return 'Yahoo Mail access expired or was revoked. Connect Yahoo Mail again.';
    }
    return 'Gmail access expired or was revoked. Connect Gmail again.';
  }
  if (lower.includes('hasn') && lower.includes('verified')) {
    return 'Google has not verified OWEVIA yet. Tap Advanced, then Go to cjyvdfrpbvqelfdimwui.supabase.co (unsafe), then allow mail access. Back to safety cancels connect.';
  }
  if (lower.includes('mail service not enabled') || lower.includes('failedprecondition')) {
    return 'This Google account does not have Gmail enabled.';
  }
  if (lower.includes('ratelimit') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return 'Gmail is temporarily rate-limited. Wait a minute and try the scan again.';
  }
  return message;
}

export function gmailNeedsReconnect(message: string | null | undefined) {
  const explained = explainGmailError(message);
  return (
    explained === GMAIL_MISSING_SCOPE_MESSAGE ||
    explained.toLowerCase().includes('connect gmail again') ||
    explained.toLowerCase().includes('reconnect')
  );
}
