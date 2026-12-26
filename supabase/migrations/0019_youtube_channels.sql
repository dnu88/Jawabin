-- YouTube channels: the stored token is Google's refresh token.
alter table public.accounts drop constraint if exists accounts_auth_mode_check;
alter table public.accounts add constraint accounts_auth_mode_check
  check (auth_mode in ('instagram_login', 'unified_login', 'threads_login', 'facebook_login', 'youtube_login'));
alter table public.accounts add constraint accounts_youtube_mode check ((platform = 'youtube') = (auth_mode = 'youtube_login'));

-- Saves a connection in one statement, so a channel can never move to another user.
create or replace function public.connect_youtube_channel(p_user_id uuid, p_account jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  saved uuid;
begin
  if p_user_id is null or coalesce(p_account->>'platform_user_id', '') !~ '^UC[A-Za-z0-9_-]{22}$' or coalesce(p_account->>'access_token_encrypted', '') = '' then
    raise exception 'invalid YouTube channel' using errcode = '22023';
  end if;
  insert into public.accounts as existing (user_id, platform, platform_user_id, username, name, picture, access_token_encrypted, token_expires_at, auth_mode)
  values (p_user_id, 'youtube', p_account->>'platform_user_id', coalesce(p_account->>'username', ''), coalesce(p_account->>'name', ''),
    coalesce(p_account->>'picture', ''), p_account->>'access_token_encrypted', (p_account->>'token_expires_at')::timestamptz, 'youtube_login')
  on conflict (platform, platform_user_id) do update set
    username = excluded.username, name = excluded.name, picture = excluded.picture,
    access_token_encrypted = excluded.access_token_encrypted, token_expires_at = excluded.token_expires_at
  where existing.user_id = p_user_id
  returning existing.id into saved;
  if saved is null then
    raise exception 'YouTube channel belongs to another user' using errcode = '42501';
  end if;
  return saved;
end;
$$;
revoke all on function public.connect_youtube_channel(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.connect_youtube_channel(uuid, jsonb) to service_role;
