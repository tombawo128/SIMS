-- Regression coverage for the student-to-faculty placement workflow and
-- the automatic final-grade contract used by the frontend.
begin;
create extension if not exists pgtap;

select plan(11);

select is(
  to_regclass('public.faculty_supervisor_requests') is not null,
  true,
  'faculty supervisor request records are available'
);

select is(
  (
    select count(*)::bigint
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'weekly_logs'
      and column_name in ('rating_scores', 'rating_overall', 'rating_comment', 'rated_by', 'rated_at')
  ),
  5::bigint,
  'weekly logs contain all five performance-rating fields'
);

select is(
  to_regprocedure('public.request_faculty_supervisor(uuid)') is not null,
  true,
  'students can call the supervisor-request workflow RPC'
);

select is(
  to_regprocedure('public.rate_weekly_log(uuid,jsonb,text)') is not null,
  true,
  'faculty supervisors can call the weekly-rating workflow RPC'
);

select is(
  to_regprocedure('public.record_grade(uuid,text)') is not null,
  true,
  'frontend automatic-grade RPC signature exists'
);

select is(
  pg_get_function_result(to_regprocedure('public.record_grade(uuid,text)')),
  'numeric',
  'automatic-grade RPC returns the calculated numeric result'
);

select is(
  to_regprocedure('public.record_grade(uuid,numeric,text)') is null,
  true,
  'obsolete manually supplied grade signature is absent'
);

select is(
  (
    select c.relrowsecurity
    from pg_class c
    where c.oid = 'public.faculty_supervisor_requests'::regclass
  ),
  true,
  'faculty supervisor request records have row-level security enabled'
);

select is(
  has_table_privilege('authenticated', 'public.faculty_supervisor_requests', 'select'),
  true,
  'authenticated users have only the intended read grant for supervisor requests'
);

select is(
  has_table_privilege('authenticated', 'public.faculty_supervisor_requests', 'insert'),
  false,
  'authenticated users cannot insert supervisor requests directly'
);

select is(
  has_function_privilege('anon', 'public.request_faculty_supervisor(uuid)', 'execute'),
  false,
  'anonymous users cannot request a faculty supervisor'
);

select * from finish();
rollback;
