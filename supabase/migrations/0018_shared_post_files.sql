-- One file can serve several posts, one per account. It may only be removed once
-- no unpublished post uses it. Without paths: everything unused for a day.
create index if not exists scheduled_posts_media on public.scheduled_posts using gin (media jsonb_path_ops);

create or replace function public.unused_post_files(p_paths text[] default null)
returns table (path text)
language sql
stable
set search_path = ''
as $$
  select u.path from public.post_uploads u
  where (case when p_paths is null then u.created_at < now() - interval '1 day' else u.path = any (p_paths) end)
    and not exists (
      select 1 from public.scheduled_posts p
      where p.status <> 'published' and p.media @> jsonb_build_array(jsonb_build_object('path', u.path))
    )
  limit 500;
$$;
revoke all on function public.unused_post_files(text[]) from public, anon, authenticated;
grant execute on function public.unused_post_files(text[]) to service_role;
