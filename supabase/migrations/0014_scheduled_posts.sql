-- Scheduled Instagram posts. Files wait in a private bucket and are removed once published.
create table if not exists public.scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  kind text not null default 'post' check (kind in ('post', 'story')),
  caption text not null default '',
  first_comment text not null default '',
  rule_id uuid references public.rules (id) on delete set null,
  media jsonb not null default '[]',
  publish_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('draft', 'scheduled', 'preparing', 'ready', 'publishing', 'published', 'failed')),
  -- Changes on every edit, so work started on an older version can never be saved or published.
  revision uuid not null default gen_random_uuid(),
  containers text[] not null default '{}',
  creation_id text not null default '',
  attempts integer not null default 0,
  next_run_at timestamptz not null default now(),
  media_id text not null default '',
  permalink text not null default '',
  error text not null default '',
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists scheduled_posts_user on public.scheduled_posts (user_id, publish_at);
create index if not exists scheduled_posts_due on public.scheduled_posts (next_run_at)
  where status in ('scheduled', 'preparing', 'ready', 'publishing');
alter table public.scheduled_posts enable row level security;

-- Every upload, so files that lose their post or owner can still be found and removed.
create table if not exists public.post_uploads (
  path text primary key,
  user_id uuid references auth.users (id) on delete set null,
  post_id uuid references public.scheduled_posts (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists post_uploads_post on public.post_uploads (post_id);
alter table public.post_uploads enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posts', 'posts', false, 52428800, array['image/jpeg', 'video/mp4', 'video/quicktime'])
on conflict (id) do nothing;

-- Takes one due post and leases it for three minutes, so overlapping calls never share one.
create or replace function public.claim_scheduled_post()
returns setof public.scheduled_posts
language sql
set search_path = ''
as $$
  update public.scheduled_posts set next_run_at = now() + interval '3 minutes'
  where id = (
    select id from public.scheduled_posts
    where status in ('scheduled', 'preparing', 'ready', 'publishing') and next_run_at <= now()
    order by next_run_at limit 1
    for update skip locked
  )
  returning *;
$$;
revoke all on function public.claim_scheduled_post() from public, anon, authenticated;
grant execute on function public.claim_scheduled_post() to service_role;
