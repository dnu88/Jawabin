-- Threads accounts sit next to Instagram ones, with their own login and token lifecycle.
alter table public.accounts drop constraint if exists accounts_auth_mode_check;
alter table public.accounts add constraint accounts_auth_mode_check
  check (auth_mode in ('instagram_login', 'unified_login', 'threads_login'));
alter table public.accounts add constraint accounts_threads_mode check ((platform = 'threads') = (auth_mode = 'threads_login'));

-- Saves a connection in one statement, so an account can never move to another user.
create or replace function public.connect_threads_account(p_user_id uuid, p_account jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  saved uuid;
begin
  if p_user_id is null or coalesce(p_account->>'platform_user_id', '') !~ '^[0-9]+$' or coalesce(p_account->>'access_token_encrypted', '') = '' then
    raise exception 'invalid Threads account' using errcode = '22023';
  end if;
  insert into public.accounts as existing (user_id, platform, platform_user_id, username, name, picture, access_token_encrypted, token_expires_at, auth_mode)
  values (p_user_id, 'threads', p_account->>'platform_user_id', coalesce(p_account->>'username', ''), coalesce(p_account->>'name', ''),
    coalesce(p_account->>'picture', ''), p_account->>'access_token_encrypted', (p_account->>'token_expires_at')::timestamptz, 'threads_login')
  on conflict (platform, platform_user_id) do update set
    username = excluded.username, name = excluded.name, picture = excluded.picture,
    access_token_encrypted = excluded.access_token_encrypted, token_expires_at = excluded.token_expires_at
  where existing.user_id = p_user_id
  returning existing.id into saved;
  if saved is null then
    raise exception 'Threads account belongs to another user' using errcode = '42501';
  end if;
  return saved;
end;
$$;
revoke all on function public.connect_threads_account(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.connect_threads_account(uuid, jsonb) to service_role;
