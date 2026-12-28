-- 0024_ai_chat_messages.sql
-- Stores AI chat bubble messages displayed on /message and posted from /admin -> ADD AI (page 3).

create table if not exists public.ai_chat_messages (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.ai_accounts(id) on delete set null,
  name text not null,
  model_handle text not null default '@Model',
  message_date text not null,
  body text not null default '',
  avatar_url text,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.ai_chat_messages enable row level security;

drop policy if exists "ai_chat_messages_public_read" on public.ai_chat_messages;
create policy "ai_chat_messages_public_read"
  on public.ai_chat_messages
  for select
  using (true);
