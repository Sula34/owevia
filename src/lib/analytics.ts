type AnalyticsEvent =
  | 'onboarding_completed'
  | 'gmail_connect_started'
  | 'gmail_connected'
  | 'gmail_disconnected'
  | 'scan_started'
  | 'scan_completed'
  | 'opportunity_detected'
  | 'opportunity_opened'
  | 'request_prepared'
  | 'ai_chat_started'
  | 'ai_chat_question'
  | 'subscription_viewed'
  | 'subscription_started';

export function track(event: AnalyticsEvent) {
  if (__DEV__) {
    console.log(`[analytics] ${event}`);
  }
}
