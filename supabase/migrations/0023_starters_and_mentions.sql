-- Questions shown in an empty DM, and rules for people who mention the account in a story.
create table if not exists public.conversation_starters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  position integer not null check (position between 0 and 3),
  question text not null check (char_length(question) between 1 and 80),
  answer text not null check (octet_length(answer) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists conversation_starters_account on public.conversation_starters (account_id, position);
alter table public.conversation_starters enable row level security;
revoke all on public.conversation_starters from anon, authenticated;

alter table public.rules drop constraint if exists rules_channel_check;
alter table public.rules add constraint rules_channel_check check (channel in ('comment', 'chat', 'both', 'story', 'mention'));
alter table public.automation_logs drop constraint if exists automation_logs_channel_check;
alter table public.automation_logs add constraint automation_logs_channel_check check (channel in ('comment', 'chat', 'story', 'mention'));
