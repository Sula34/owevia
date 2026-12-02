create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'plus')),
  plus_expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.user_plans enable row level security;

drop policy if exists user_plans_select_own on public.user_plans;
create policy user_plans_select_own on public.user_plans
  for select to authenticated using (auth.uid() = user_id);

revoke insert, update, delete on public.user_plans from public, anon, authenticated;
grant select on public.user_plans to authenticated;
