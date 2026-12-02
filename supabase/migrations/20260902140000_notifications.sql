alter table public.push_tokens
  add column if not exists lock_screen_privacy text not null default 'generic';

alter table public.push_tokens drop constraint if exists push_tokens_lock_screen_privacy_check;
alter table public.push_tokens add constraint push_tokens_lock_screen_privacy_check
  check (lock_screen_privacy in ('hidden', 'generic', 'detailed'));
