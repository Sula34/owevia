/** OpenAI API payloads must not store or train on Gmail-derived text. */
export const OPENAI_NO_TRAINING = {
  store: false,
} as const;

type OpenAiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    type?: string;
  };
};

export async function readOpenAiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as OpenAiErrorBody;
    const code = body.error?.code ?? body.error?.type;
    const message = body.error?.message ?? '';

    if (code === 'credit_balance_exhausted' || message.toLowerCase().includes('insufficient_quota')) {
      return 'OpenAI credits are exhausted. Add billing or credits at platform.openai.com, then try Ask OWEVIA again.';
    }
    if (code === 'invalid_api_key' || message.toLowerCase().includes('incorrect api key')) {
      return 'The OpenAI key on the server is invalid. Update OPENAI_API_KEY in Supabase Edge Function secrets.';
    }
    if (code === 'rate_limit_exceeded') {
      return 'OpenAI rate limit reached. Wait a minute and try again.';
    }
    if (message) return `OpenAI error: ${message.slice(0, 180)}`;
  } catch {
    // Fall through to generic message.
  }
  return 'The AI assistant is unavailable right now.';
}
