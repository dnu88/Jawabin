-- Keywords that match whole words only, and people who asked for no more automatic DMs.
-- Existing rules keep matching anywhere in the text.
alter table public.rules add column if not exists whole_word boolean not null default false;
alter table public.contact_details add column if not exists dm_stopped_at timestamptz;

create or replace view public.contacts with (security_invoker = true) as
select people.*,
  coalesce(d.stage, 'new') as stage, coalesce(d.tags, '{}') as tags, coalesce(d.email, '') as email, coalesce(d.phone, '') as phone,
  coalesce(d.note, '') as note, d.follow_up_at, coalesce(d.follow_up_note, '') as follow_up_note,
  lower(concat_ws(' ', people.username, d.email, d.phone, d.note, array_to_string(d.tags, ' '))) as search,
  d.dm_stopped_at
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
