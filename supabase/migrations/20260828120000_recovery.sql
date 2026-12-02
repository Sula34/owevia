-- OWEVIA recovery schema
-- Users can read their own rows. Clients cannot insert opportunities or tokens.

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('gmail')),
  account_email text not null,
  status text not null default 'connected' check (status in ('disconnected', 'connected', 'syncing', 'error')),
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (user_id, provider, account_email)
);

-- Token vault: RLS enabled with no policies, so only the service role can read/write.
create table if not exists public.gmail_token_vault (
  data_source_id uuid primary key references public.data_sources (id) on delete cascade,
  refresh_token text not null,
  access_token text,
  client_id text,
  expires_at timestamptz,
  scope text,
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  data_source_id uuid not null references public.data_sources (id) on delete cascade,
  provider_message_id text not null,
  thread_id text,
  sent_at timestamptz,
  from_address text,
  subject text,
  snippet text,
  body_text text,
  classification text not null default 'unknown' check (classification in ('order', 'refund', 'subscription', 'unknown')),
  created_at timestamptz not null default now(),
  unique (data_source_id, provider_message_id)
);

create table if not exists public.extracted_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message_id uuid not null references public.messages (id) on delete cascade,
  merchant_name text,
  merchant_domain text,
  order_reference text,
  product_name text,
  purchase_amount numeric,
  currency text default 'USD',
  purchase_date date,
  category text not null default 'unknown' check (category in ('order', 'refund', 'subscription', 'unknown')),
  confidence text not null default 'unable' check (confidence in ('high', 'medium', 'low', 'unable')),
  extraction_source text not null check (extraction_source in ('rules', 'ai')),
  created_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('return_window', 'refund_status', 'subscription_price_change')),
  status text not null default 'found' check (
    status in ('found', 'reviewed', 'action_ready', 'submitted', 'waiting', 'recovered', 'not_eligible')
  ),
  title text not null,
  explanation text not null,
  why_it_matters text not null,
  potential_amount numeric,
  currency text default 'USD',
  merchant_name text not null,
  merchant_domain text,
  evidence jsonb not null default '{}'::jsonb,
  source_purchase_ids uuid[] not null default '{}',
  draft_request text,
  fingerprint text not null,
  found_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, fingerprint)
);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  opportunity_id uuid references public.opportunities (id) on delete set null,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.scan_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  data_source_id uuid references public.data_sources (id) on delete set null,
  status text not null check (
    status in ('queued', 'connecting', 'reading', 'analyzing', 'detecting', 'complete', 'failed')
  ),
  stage text,
  error text,
  messages_examined integer not null default 0,
  opportunities_created integer not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists data_sources_user_id_idx on public.data_sources (user_id);
create index if not exists messages_user_id_idx on public.messages (user_id);
create index if not exists extracted_purchases_user_id_idx on public.extracted_purchases (user_id);
create index if not exists opportunities_user_id_idx on public.opportunities (user_id);
create index if not exists activity_events_user_id_idx on public.activity_events (user_id);
create index if not exists scan_jobs_user_id_idx on public.scan_jobs (user_id, started_at desc);

alter table public.data_sources enable row level security;
alter table public.gmail_token_vault enable row level security;
alter table public.messages enable row level security;
alter table public.extracted_purchases enable row level security;
alter table public.opportunities enable row level security;
alter table public.activity_events enable row level security;
alter table public.scan_jobs enable row level security;

drop policy if exists data_sources_select_own on public.data_sources;
create policy data_sources_select_own on public.data_sources
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists messages_select_own on public.messages;
create policy messages_select_own on public.messages
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists extracted_purchases_select_own on public.extracted_purchases;
create policy extracted_purchases_select_own on public.extracted_purchases
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists opportunities_select_own on public.opportunities;
create policy opportunities_select_own on public.opportunities
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists opportunities_update_own on public.opportunities;
create policy opportunities_update_own on public.opportunities
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists activity_events_select_own on public.activity_events;
create policy activity_events_select_own on public.activity_events
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists scan_jobs_select_own on public.scan_jobs;
create policy scan_jobs_select_own on public.scan_jobs
  for select to authenticated using (auth.uid() = user_id);

revoke all on public.gmail_token_vault from public, anon, authenticated;

revoke insert, delete on public.opportunities from authenticated;
revoke insert, update, delete on public.messages from authenticated;
revoke insert, update, delete on public.extracted_purchases from authenticated;
revoke insert, update, delete on public.activity_events from authenticated;
revoke insert, update, delete on public.scan_jobs from authenticated;
revoke insert, update, delete on public.data_sources from authenticated;

grant select on public.data_sources to authenticated;
grant select on public.messages to authenticated;
grant select on public.extracted_purchases to authenticated;
grant select on public.opportunities to authenticated;
grant update (status, draft_request, updated_at) on public.opportunities to authenticated;
grant select on public.activity_events to authenticated;
grant select on public.scan_jobs to authenticated;
