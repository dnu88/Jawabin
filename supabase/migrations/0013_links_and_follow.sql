-- Counts who opened a link sent by a rule, and lets a rule ask for a follow first.
alter table public.rules
  add column if not exists require_follow boolean not null default false,
  add column if not exists follow_text text not null default '';

-- One row per link sent to one person. Deleting a rule keeps the link working,
-- because it already sits in someone's DM.
create table if not exists public.tracked_links (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  rule_id uuid references public.rules (id) on delete set null,
  person_id text not null default '',
  url text not null,
  clicks integer not null default 0,
  first_clicked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tracked_links_rule on public.tracked_links (user_id, rule_id);
alter table public.tracked_links enable row level security;

create or replace view public.rule_link_stats with (security_invoker = true) as
select user_id, rule_id, count(*)::integer as sent, (count(*) filter (where clicks > 0))::integer as opened
from public.tracked_links where rule_id is not null
group by user_id, rule_id;
revoke all on public.rule_link_stats from anon, authenticated;
grant select on public.rule_link_stats to service_role;

create or replace function public.open_tracked_link(p_id text, p_count boolean)
returns text
language sql
set search_path = ''
as $$
  update public.tracked_links
  set clicks = clicks + p_count::integer,
      first_clicked_at = case when p_count then coalesce(first_clicked_at, now()) else first_clicked_at end
  where id = p_id
  returning url;
$$;
revoke all on function public.open_tracked_link(text, boolean) from public, anon, authenticated;
grant execute on function public.open_tracked_link(text, boolean) to service_role;
