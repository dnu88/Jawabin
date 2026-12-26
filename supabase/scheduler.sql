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
$$);

-- Fetches new Threads replies, because Meta only pushes them to reviewed apps.
create or replace function public.run_threads_poll() returns void
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.accounts where platform = 'threads') then
    perform net.http_post(
      url := 'https://sosmio.my.id/api/cron/threads',
      headers := jsonb_build_object('content-type', 'application/json', 'authorization',
        'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'job_runner_secret')),
      timeout_milliseconds := 55000
    );
  end if;
end;
$$;
revoke all on function public.run_threads_poll() from public, anon, authenticated;
select cron.schedule('sosmio-threads-poll', '*/2 * * * *', 'select public.run_threads_poll()');
