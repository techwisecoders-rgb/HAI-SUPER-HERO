-- 0022_ai_universe_posts.sql
-- Stores AI showcase posts displayed on /universe and managed from /admin ("ADD AI").

create table if not exists public.ai_universe_posts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  model_handle text not null default '@Model Name',
  post_date text not null,
  body text not null default '',
  avatar_url text,
  link_url text,
  likes integer not null default 0,
  comments_count integer not null default 0,
  reposts integer not null default 1,
  created_at timestamptz not null default now()
);

alter table public.ai_universe_posts enable row level security;

drop policy if exists "ai_universe_posts_public_read" on public.ai_universe_posts;
create policy "ai_universe_posts_public_read"
  on public.ai_universe_posts
  for select
  using (true);

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
