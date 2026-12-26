-- Richer rules (answer everything, exact match, exceptions, DM the commenter,
-- hide the comment, story replies), a log of every automated action, and a
-- contacts view. Existing rules keep behaving exactly as before.

alter table public.rules drop constraint if exists rules_type_check;
alter table public.rules add constraint rules_type_check check (type in ('keyword', 'text', 'ai'));
alter table public.rules drop constraint if exists rules_channel_check;
alter table public.rules add constraint rules_channel_check check (channel in ('comment', 'chat', 'both', 'story'));

alter table public.rules
  add column if not exists exact_match boolean not null default false,
  add column if not exists exclude text[] not null default '{}',
  add column if not exists public_reply boolean not null default true,
  add column if not exists dm_reply text not null default '',
  add column if not exists hide_comment boolean not null default false,
  add column if not exists once_per_day boolean not null default false;

alter table public.comments
  add column if not exists dm_text text not null default '',
  add column if not exists hidden boolean not null default false;

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  rule_id uuid references public.rules (id) on delete set null,
  rule_name text not null default '',
  channel text not null check (channel in ('comment', 'chat', 'story')),
  action text not null check (action in ('reply', 'dm', 'hide')),
  person_id text not null default '',
  person_name text not null default '',
  incoming text not null default '',
  outgoing text not null default '',
  status text not null check (status in ('success', 'failed')),
  error text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists automation_logs_user_created on public.automation_logs (user_id, created_at desc);
create index if not exists automation_logs_person on public.automation_logs (rule_id, person_id, created_at desc);
-- Same rule as the other tables: no policies, only the server reads it.
alter table public.automation_logs enable row level security;

-- One row per person per account, from comments and direct messages. Views skip
-- row level security by default, so access is closed explicitly.
create or replace view public.contacts with (security_invoker = true) as
select user_id, account_id, person_id,
  coalesce(max(nullif(username, '')), '') as username,
  sum(comments)::integer as comments,
  max(chat_id) as chat_id,
  max(last_at) as last_at
from (
  select user_id, account_id, from_id as person_id, from_username as username, 1 as comments, null::text as chat_id, created_at as last_at
  from public.comments where from_id <> ''
  union all
  select user_id, account_id, participant_id, participant_username, 0, id::text, last_message_at
  from public.chats where participant_id <> ''
) people
group by user_id, account_id, person_id;
revoke all on public.contacts from anon, authenticated;
grant select on public.contacts to service_role;
