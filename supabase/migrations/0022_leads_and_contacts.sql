-- Reminders for links nobody opened, asking for an email or phone number before
-- the link, a limit on answers per person and period, and notes on contacts.
alter table public.rules
  add column if not exists remind_minutes integer not null default 0 check (remind_minutes between 0 and 1380),
  add column if not exists remind_text text not null default '',
  add column if not exists ask_for text not null default '' check (ask_for in ('', 'email', 'phone')),
  add column if not exists ask_text text not null default '',
  add column if not exists ask_retry text not null default '',
  add column if not exists limit_count integer not null default 1 check (limit_count between 1 and 20),
  add column if not exists limit_hours integer not null default 0 check (limit_hours in (0, 1, 6, 24, 168, 720));
-- once_per_day is no longer read; limit_hours replaces it.
update public.rules set limit_hours = 24 where once_per_day and limit_hours = 0;

-- A later message of an answer already given (link, question, reminder) must not use up the limit.
alter table public.automation_logs add column if not exists step boolean not null default false;
-- A job with a link is the reminder for that link.
alter table public.automation_jobs add column if not exists link_id text references public.tracked_links (id) on delete cascade;
create index if not exists tracked_links_person on public.tracked_links (rule_id, person_id, created_at desc);

-- The question this person still has to answer before the link goes out.
alter table public.chats
  add column if not exists ask_rule_id uuid references public.rules (id) on delete set null,
  add column if not exists ask_until timestamptz,
  add column if not exists ask_tries integer not null default 0;

-- What the owner, or an answered question, adds to a contact.
create table if not exists public.contact_details (
  account_id uuid not null references public.accounts (id) on delete cascade,
  person_id text not null check (person_id <> ''),
  user_id uuid not null references auth.users (id) on delete cascade,
  stage text not null default 'new' check (stage in ('new', 'talking', 'interested', 'won', 'lost')),
  tags text[] not null default '{}',
  email text not null default '',
  phone text not null default '',
  note text not null default '',
  follow_up_at timestamptz,
  follow_up_note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (account_id, person_id)
);
create index if not exists contact_details_due on public.contact_details (user_id, follow_up_at) where follow_up_at is not null;
alter table public.contact_details enable row level security;
revoke all on public.contact_details from anon, authenticated;

create or replace view public.contacts with (security_invoker = true) as
select people.*,
  coalesce(d.stage, 'new') as stage, coalesce(d.tags, '{}') as tags, coalesce(d.email, '') as email, coalesce(d.phone, '') as phone,
  coalesce(d.note, '') as note, d.follow_up_at, coalesce(d.follow_up_note, '') as follow_up_note,
  lower(concat_ws(' ', people.username, d.email, d.phone, d.note, array_to_string(d.tags, ' '))) as search
from (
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
  ) seen
  group by user_id, account_id, person_id
) people
left join public.contact_details d on d.account_id = people.account_id and d.person_id = people.person_id and d.user_id = people.user_id;
revoke all on public.contacts from anon, authenticated;
grant select on public.contacts to service_role;
