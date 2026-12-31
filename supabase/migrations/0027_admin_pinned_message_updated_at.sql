-- 0027_admin_pinned_message_updated_at.sql
-- Automatically bumps updated_at whenever a row in admin_pinned_messages
-- is edited in Supabase Table Editor so the latest edited message shows first.

create or replace function public.set_admin_pinned_messages_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_admin_pinned_messages_updated_at on public.admin_pinned_messages;
create trigger trg_admin_pinned_messages_updated_at
  before update on public.admin_pinned_messages
  for each row
  execute function public.set_admin_pinned_messages_updated_at();
