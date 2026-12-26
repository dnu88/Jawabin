-- Facebook Pages sit next to Instagram and Threads accounts, each with its own Page token.
alter table public.accounts drop constraint if exists accounts_auth_mode_check;
alter table public.accounts add constraint accounts_auth_mode_check
  check (auth_mode in ('instagram_login', 'unified_login', 'threads_login', 'facebook_login'));
alter table public.accounts add constraint accounts_facebook_mode check ((platform = 'facebook') = (auth_mode = 'facebook_login'));

-- Saves all shared Pages or none, and never moves a Page to another user.
create or replace function public.connect_facebook_pages(p_user_id uuid, p_pages jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  page jsonb;
  saved uuid;
begin
  if p_user_id is null or jsonb_typeof(p_pages) is distinct from 'array' or jsonb_array_length(p_pages) not between 1 and 100 then
    raise exception 'invalid Facebook Pages' using errcode = '22023';
  end if;
  for page in select * from jsonb_array_elements(p_pages) loop
    if coalesce(page->>'platform_user_id', '') !~ '^[0-9]+$' or coalesce(page->>'access_token_encrypted', '') = '' then
      raise exception 'invalid Facebook Page' using errcode = '22023';
    end if;
    saved := null;
    insert into public.accounts as existing (user_id, platform, platform_user_id, username, name, picture, access_token_encrypted, token_expires_at, auth_mode)
    values (p_user_id, 'facebook', page->>'platform_user_id', coalesce(page->>'username', ''), coalesce(page->>'name', ''),
      coalesce(page->>'picture', ''), page->>'access_token_encrypted', (page->>'token_expires_at')::timestamptz, 'facebook_login')
    on conflict (platform, platform_user_id) do update set
      username = excluded.username, name = excluded.name, picture = excluded.picture,
      access_token_encrypted = excluded.access_token_encrypted, token_expires_at = excluded.token_expires_at
    where existing.user_id = p_user_id
    returning existing.id into saved;
    if saved is null then
      raise exception 'Facebook Page belongs to another user' using errcode = '42501';
    end if;
  end loop;
end;
$$;
revoke all on function public.connect_facebook_pages(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.connect_facebook_pages(uuid, jsonb) to service_role;
