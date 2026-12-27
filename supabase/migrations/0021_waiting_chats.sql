-- The work queue lists chats whose last word came from the customer. "Done" holds
-- until that person writes again, so done_at keeps the message it was set for.
alter table public.chats add column if not exists done_at timestamptz;
alter table public.chats add column if not exists waiting boolean generated always as (
  coalesce(last_inbound_at >= last_message_at and (done_at is null or done_at < last_inbound_at), false)
) stored;
create index if not exists chats_waiting on public.chats (user_id, last_inbound_at desc) where waiting;
