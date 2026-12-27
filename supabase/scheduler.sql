-- Production scheduler for delayed answers. Run once per project, by hand, after
-- migration 0014: it needs pg_cron, pg_net and a vault secret named
-- `job_runner_secret` equal to JOB_RUNNER_SECRET in Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Calls the server only when something is due: a delayed answer or a scheduled post.
create or replace function public.run_due_automation_jobs() returns void
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.automation_jobs where status = 'pending' and run_at <= now())
    or exists (select 1 from public.scheduled_posts where status in ('scheduled', 'preparing', 'ready', 'publishing') and next_run_at <= now()) then
    perform net.http_post(
      url := 'https://sosmio.my.id/api/cron/jobs',
      headers := jsonb_build_object('content-type', 'application/json', 'authorization',
        'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'job_runner_secret')),
      timeout_milliseconds := 55000
    );
  end if;
end;
$$;
revoke all on function public.run_due_automation_jobs() from public, anon, authenticated;

select cron.schedule('sosmio-automation-jobs', '10 seconds', 'select public.run_due_automation_jobs()');
select cron.schedule('sosmio-automation-cleanup', '17 19 * * *', $$
  delete from public.automation_jobs where status <> 'pending' and created_at < now() - interval '7 days';
  delete from cron.job_run_details where end_time < now() - interval '2 days';
  delete from public.sent_messages where created_at < now() - interval '2 days';
$$);

-- Fetches new Threads replies and YouTube comments: Meta only pushes them to
-- reviewed apps, and YouTube does not push them at all.
-- pg_net reuses a connection the server has closed after two idle minutes, so
-- that call never arrives. It is sent again ten seconds later, twice at most.
create table if not exists public.scheduler_calls (
  name text primary key,
  request_id bigint not null,
  requested_at timestamptz not null,
  attempts integer not null default 1
);
alter table public.scheduler_calls enable row level security;
revoke all on public.scheduler_calls from anon, authenticated;

create or replace function public.run_threads_poll() returns void
language plpgsql
set search_path = ''
as $$
declare
  last public.scheduler_calls;
  retry boolean;
  request bigint;
begin
  if not exists (select 1 from public.accounts where platform in ('threads', 'youtube')) then return; end if;
  select * into last from public.scheduler_calls where name = 'threads';
  retry := last.attempts < 3 and exists (
    select 1 from net._http_response where id = last.request_id and status_code is null and error_msg is not null and not coalesce(timed_out, false));
  if last.requested_at > now() - interval '115 seconds' and not coalesce(retry, false) then return; end if;
  request := net.http_post(
    url := 'https://sosmio.my.id/api/cron/threads',
    headers := jsonb_build_object('content-type', 'application/json', 'authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'job_runner_secret')),
    timeout_milliseconds := 55000
  );
  insert into public.scheduler_calls as c (name, request_id, requested_at) values ('threads', request, now())
  on conflict (name) do update set request_id = excluded.request_id, requested_at = excluded.requested_at,
    attempts = case when coalesce(retry, false) then c.attempts + 1 else 1 end;
end;
$$;
revoke all on function public.run_threads_poll() from public, anon, authenticated;
select cron.schedule('sosmio-threads-poll', '10 seconds', 'select public.run_threads_poll()');
