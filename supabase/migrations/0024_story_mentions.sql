-- Accounts mentioned in a scheduled Instagram story, without the @.
alter table public.scheduled_posts add column if not exists mentions text[] not null default '{}';
