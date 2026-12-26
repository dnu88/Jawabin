-- The size of each upload, for the story limit and a storage cap per user.
alter table public.post_uploads add column if not exists size_bytes bigint not null default 0;
