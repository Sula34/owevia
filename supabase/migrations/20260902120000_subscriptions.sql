alter table public.user_plans drop constraint if exists user_plans_plan_check;
alter table public.user_plans add constraint user_plans_plan_check
  check (plan in ('free', 'plus', 'pro'));

alter table public.user_plans
  add column if not exists store_product_id text,
  add column if not exists store_transaction_id text,
  add column if not exists store_platform text;

create unique index if not exists user_plans_store_transaction_id_key
  on public.user_plans (store_transaction_id)
  where store_transaction_id is not null;
