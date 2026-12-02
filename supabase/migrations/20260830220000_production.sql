alter table public.messages drop constraint if exists messages_classification_check;
alter table public.messages add constraint messages_classification_check
  check (classification in ('order', 'refund', 'subscription', 'credit', 'warranty', 'unknown'));

alter table public.extracted_purchases drop constraint if exists extracted_purchases_category_check;
alter table public.extracted_purchases add constraint extracted_purchases_category_check
  check (category in ('order', 'refund', 'subscription', 'credit', 'warranty', 'unknown'));

alter table public.opportunities drop constraint if exists opportunities_kind_check;
alter table public.opportunities add constraint opportunities_kind_check
  check (kind in (
    'return_window',
    'refund_status',
    'subscription_price_change',
    'unused_credit',
    'warranty',
    'duplicate_charge'
  ));

alter table public.opportunities drop constraint if exists opportunities_status_check;
alter table public.opportunities add constraint opportunities_status_check
  check (status in (
    'found',
    'reviewed',
    'action_ready',
    'submitted',
    'waiting',
    'recovered',
    'not_eligible',
    'dismissed'
  ));

alter table public.user_plans drop constraint if exists user_plans_plan_check;
alter table public.user_plans add constraint user_plans_plan_check
  check (plan in ('free', 'plus', 'pro'));

create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists assistant_messages_user_id_idx
  on public.assistant_messages (user_id, created_at desc);

alter table public.assistant_messages enable row level security;

drop policy if exists assistant_messages_select_own on public.assistant_messages;
create policy assistant_messages_select_own on public.assistant_messages
  for select to authenticated using (auth.uid() = user_id);

revoke insert, update, delete on public.assistant_messages from public, anon, authenticated;
grant select on public.assistant_messages to authenticated;

create table if not exists public.push_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token text not null,
  platform text not null,
  updated_at timestamptz not null default now()
);

alter table public.push_tokens enable row level security;

drop policy if exists push_tokens_select_own on public.push_tokens;
create policy push_tokens_select_own on public.push_tokens
  for select to authenticated using (auth.uid() = user_id);

revoke insert, update, delete on public.push_tokens from public, anon, authenticated;
grant select, insert, update on public.push_tokens to authenticated;

drop policy if exists push_tokens_insert_own on public.push_tokens;
create policy push_tokens_insert_own on public.push_tokens
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists push_tokens_update_own on public.push_tokens;
create policy push_tokens_update_own on public.push_tokens
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
