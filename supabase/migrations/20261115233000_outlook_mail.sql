-- Hotmail / Outlook.com / Microsoft 365 use provider = outlook.

alter table public.data_sources drop constraint if exists data_sources_provider_check;
alter table public.data_sources
  add constraint data_sources_provider_check check (provider in ('gmail', 'outlook'));
