-- While the owner answers a chat, automatic answers there wait until this time.
alter table public.chats add column if not exists paused_until timestamptz;

-- Meta reports every DM an account sends, ours included. Remembering the ids of
-- ours tells them apart from what the owner types in Instagram itself.
create table if not exists public.sent_messages (
  mid text primary key,
  created_at timestamptz not null default now()
);
alter table public.sent_messages enable row level security;
revoke all on public.sent_messages from anon, authenticated;

-- Facts the AI may use. Without an account they count for all of the owner's accounts.
create table if not exists public.knowledge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  topic text not null check (char_length(topic) between 1 and 200),
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists knowledge_user on public.knowledge (user_id, created_at);
alter table public.knowledge enable row level security;
revoke all on public.knowledge from anon, authenticated;
