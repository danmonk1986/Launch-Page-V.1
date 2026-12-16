-- V20-550 (Dan, Dec 16): ⚙ › Beta Testers gets the gate columns, per tester (counts only, admin only as before).
-- In plain words: for each account, when setup finished, how many days the routine was logged, how many one-time
-- launches were due and how many got done, finished launch runs and on how many days, and when the day-7 and
-- day-14 check-ins were answered. Same admin-only rule; nothing is stored, it only reads.
drop function if exists public.admin_beta_overview();
create function public.admin_beta_overview()
 returns table(email text, joined timestamptz, last_sign_in timestamptz, setup text, setup_seconds integer, days_opened bigint,
   days_7 bigint, last_open timestamptz, track text, setup_done_at timestamptz, routine_days bigint, launch_slots bigint,
   launch_slots_done bigint, runs_done bigint, run_days bigint, day7_at timestamptz, day14_at timestamptz)
 language sql stable security definer set search_path to 'public', 'auth'
as $function$
  select u.email::text, u.created_at, u.last_sign_in_at,
    coalesce(s.account ->> 'setup', case when coalesce(s.account ->> 'birthday', '') <> '' then 'done' else 'not started' end),
    nullif(s.account ->> 'setupSeconds', '')::integer,
    (select count(*) from public.app_opens o where o.user_id = u.id),
    (select count(*) from public.app_opens o where o.user_id = u.id and o.day > current_date - 7),
    (select max(o.last_at) from public.app_opens o where o.user_id = u.id),
    case when u.raw_app_meta_data ->> 'role' = 'admin' then 'admin' else coalesce(u.raw_app_meta_data ->> 'beta_track', 'launch') end,
    nullif(s.account ->> 'setupDoneAt', '')::timestamptz,
    (select count(*) from public.d26_days d where d.user_id = u.id and jsonb_typeof(d.ticks) = 'array' and jsonb_array_length(d.ticks) > 0),
    (select count(*) from public.launches l cross join lateral unnest(array_remove(array[l.on_date] || coalesce(l.more_dates::date[], '{}'::date[]), null)) as x(d)
       where l.user_id = u.id and l.repeat = 'once' and l.active and x.d < current_date),
    (select count(*) from public.launches l cross join lateral unnest(array_remove(array[l.on_date] || coalesce(l.more_dates::date[], '{}'::date[]), null)) as x(d)
       where l.user_id = u.id and l.repeat = 'once' and l.active and x.d < current_date
         and exists (select 1 from public.launch_log g where g.launch_id = l.id and g.day = x.d and g.outcome = 'done')),
    (select count(*) from public.launch_log g where g.user_id = u.id and g.outcome = 'done'),
    (select count(distinct coalesce(g.routine_day, g.day)) from public.launch_log g where g.user_id = u.id and g.outcome = 'done'),
    nullif(s.account ->> 'day7At', '')::timestamptz,
    nullif(s.account ->> 'day14At', '')::timestamptz
  from auth.users u
  left join public.settings s on s.user_id = u.id
  where coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  order by u.created_at desc;
$function$;
revoke all on function public.admin_beta_overview() from public, anon;
grant execute on function public.admin_beta_overview() to authenticated, service_role;
