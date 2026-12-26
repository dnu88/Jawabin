-- Rules for one post, a delay before answering, a link button in the DM (sent
-- directly or after the person taps), and the post caption as AI context.
alter table public.rules
  add column if not exists media_id text not null default '',
  add column if not exists media_label text not null default '',
  add column if not exists delay_seconds integer not null default 0 check (delay_seconds between 0 and 3600),
  add column if not exists button_text text not null default '',
  add column if not exists link_text text not null default '',
  add column if not exists link_title text not null default '',
  add column if not exists link_url text not null default '',
  add column if not exists use_caption boolean not null default false;

-- Delayed answers. A claimed job is never retried: losing one automatic answer
-- is better than sending the same one twice.
create table if not exists public.automation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  rule_id uuid not null references public.rules (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  chat_id uuid references public.chats (id) on delete cascade,
  incoming text not null default '',
  story boolean not null default false,
  run_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'done', 'skipped', 'failed')),
  error text not null default '',
  created_at timestamptz not null default now(),
  check (num_nonnulls(comment_id, chat_id) = 1)
);
create index if not exists automation_jobs_due on public.automation_jobs (run_at) where status = 'pending';
alter table public.automation_jobs enable row level security;

create or replace function public.claim_automation_jobs(p_limit integer default 10)
returns setof public.automation_jobs
language sql
set search_path = ''
as $$
  update public.automation_jobs set status = 'running'
  where id in (
    select id from public.automation_jobs
    where status = 'pending' and run_at <= now()
    order by run_at limit p_limit
    for update skip locked
  )
  returning *;
$$;
revoke all on function public.claim_automation_jobs(integer) from public, anon, authenticated;
grant execute on function public.claim_automation_jobs(integer) to service_role;
