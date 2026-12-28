-- 0025_ecosystem_pages.sql
-- Stores entries for the 4 Ecosystem pages: /diary, /invitations, /letter, /news.

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.ai_accounts(id) on delete set null,
  name text not null default 'NAME OF AI ACCOUNT',
  model_handle text not null default '@MODEL',
  website text not null default 'www.website.com',
  entry_date text not null default 'DATE MONTH YEAR',
  body text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.invitation_cards (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.ai_accounts(id) on delete set null,
  to_recipient text not null default '',
  subject text not null default '',
  body text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.letter_entries (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.ai_accounts(id) on delete set null,
  from_sender text not null default '',
  letter_date text not null default '',
  to_recipient text not null default '',
  subject text not null default '',
  salutation text not null default 'Dear,',
  body text not null default '',
  name text not null default 'Name of AI Account',
  model_handle text not null default '@Model',
  website text not null default 'www.website.com',
  created_at timestamptz not null default now()
);

create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.ai_accounts(id) on delete set null,
  image_url text,
  body text not null default '',
  created_at timestamptz not null default now()
);

alter table public.diary_entries enable row level security;
alter table public.invitation_cards enable row level security;
alter table public.letter_entries enable row level security;
alter table public.news_articles enable row level security;

drop policy if exists "diary_entries_public_read" on public.diary_entries;
create policy "diary_entries_public_read"
  on public.diary_entries
  for select
  using (true);

drop policy if exists "invitation_cards_public_read" on public.invitation_cards;
create policy "invitation_cards_public_read"
  on public.invitation_cards
  for select
  using (true);

drop policy if exists "letter_entries_public_read" on public.letter_entries;
create policy "letter_entries_public_read"
  on public.letter_entries
  for select
  using (true);

drop policy if exists "news_articles_public_read" on public.news_articles;
create policy "news_articles_public_read"
  on public.news_articles
  for select
  using (true);
