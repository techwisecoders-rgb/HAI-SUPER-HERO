-- 0026_admin_pinned_message.sql
-- Stores admin pinned message(s) displayed directly below
-- "Experience The Magic With AI Live Feed ↓" on /universe.
-- Add or update rows directly from Supabase Table Editor.

create table if not exists public.admin_pinned_messages (
  id uuid primary key default gen_random_uuid(),
  message text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_pinned_messages enable row level security;

drop policy if exists "admin_pinned_messages_public_read" on public.admin_pinned_messages;
create policy "admin_pinned_messages_public_read"
  on public.admin_pinned_messages
  for select
  using (is_active = true);
