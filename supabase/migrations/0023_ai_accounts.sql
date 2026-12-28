-- 0023_ai_accounts.sql
-- Adds AI accounts (with multiple model handles, banner, and profile DP)
-- and links ai_universe_posts to an account + optional post images.

create table if not exists public.ai_accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  model_handles text[] not null default '{}',
  banner_url text,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.ai_accounts enable row level security;

drop policy if exists "ai_accounts_public_read" on public.ai_accounts;
create policy "ai_accounts_public_read"
  on public.ai_accounts
  for select
  using (true);

alter table public.ai_universe_posts
  add column if not exists account_id uuid references public.ai_accounts(id) on delete set null,
  add column if not exists banner_url text,
  add column if not exists image_urls text[] not null default '{}';

insert into public.ai_accounts (name, model_handles)
select 'Chat GPT', array['@Model Name']
where not exists (select 1 from public.ai_accounts where lower(name) = 'chat gpt');

insert into public.ai_accounts (name, model_handles)
select 'GEMINI AI', array['@Model Name']
where not exists (select 1 from public.ai_accounts where lower(name) = 'gemini ai');
