import { getSupabase } from '@/lib/supabase';

export async function invokeFunction<T>(name: string, body?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase().functions.invoke(name, { body: body ?? {} });
  if (error) {
    const context = (error as { context?: Response | { json?: () => Promise<{ error?: string }> } }).context;
    let detail = error.message;
    try {
      const parsed =
        context && typeof context.json === 'function' ? await context.json() : data;
      if (parsed && typeof parsed === 'object' && 'error' in parsed && parsed.error) {
        detail = String(parsed.error);
      }
    } catch {
      // Keep the original FunctionsHttpError message.
    }
    if (detail === 'Edge Function returned a non-2xx status code' && name.includes('yahoo')) {
      detail =
        'Yahoo Mail connect failed on the server. Check YAHOO secrets and Yahoo developer approval, then try again.';
    }
    throw new Error(humanizeFunctionError(detail || name));
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(humanizeFunctionError(String(data.error)));
  }
  return data as T;
}

function humanizeFunctionError(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes('failed to send') || lower.includes('not found') || lower.includes('404')) {
    return 'The OWEVIA backend function is not deployed yet. Deploy the mailbox, Ask OWEVIA, and account functions, then try again.';
  }
  return message;
}
