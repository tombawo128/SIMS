-- CI rerun: regression coverage for the student-to-faculty placement workflow and
-- the automatic final-grade contract used by the frontend.
begin;
create extension if not exists pgtap;

select plan(19);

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


-- Exercise the student request lifecycle using the established CI fixtures.
reset role;
update public.profiles
set department = 'Data Science'
where id in (
  '99999999-9999-4999-8999-999999999023',
  '99999999-9999-4999-8999-999999999013'
);
update public.placements
set faculty_supervisor_id = null
where id = '66666666-6666-4666-8666-666666660002';

set local role authenticated;
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999023', true);
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999023","role":"authenticated"}', true);

select is(
  public.request_faculty_supervisor('66666666-6666-4666-8666-666666660002') is not null,
  true,
  'student can request a faculty supervisor for their active unassigned placement'
);

select is(
  public.request_faculty_supervisor('66666666-6666-4666-8666-666666660002') = (
    select id from public.faculty_supervisor_requests
    where placement_id = '66666666-6666-4666-8666-666666660002'
      and status = 'pending'
  ),
  true,
  'repeated supervisor requests return the existing pending request'
);

-- A coordinator must not impersonate the student request action.
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999003', true);
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999003","role":"authenticated"}', true);

select throws_ok(
  $placement_test$ select public.request_faculty_supervisor(
    '66666666-6666-4666-8666-666666660002'
  ) $placement_test$,
  'P0001',
  'Only the student on this placement can request a university supervisor',
  'coordinators cannot submit student supervisor requests'
);

-- Coordinator assignment must close the pending request through the placement trigger.
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999003', true);
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999003","role":"authenticated"}', true);
select public.assign_faculty_supervisor(
  '66666666-6666-4666-8666-666666660002',
  '99999999-9999-4999-8999-999999999013'
);

select is(
  (select status from public.faculty_supervisor_requests
   where placement_id = '66666666-6666-4666-8666-666666660002'),
  'assigned',
  'coordinator assignment transitions the pending request to assigned'
);

-- Assigned faculty can rate an approved weekly report; another faculty member cannot.
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999011', true);
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999011","role":"authenticated"}', true);

select public.rate_weekly_log(
  '77777777-7777-4777-8777-777777770001',
  '{"professionalism":4,"technical_skill":5,"communication":4,"initiative":4}'::jsonb,
  'Strong delivery and clear communication in the first week.'
);

select is(
  (select rating_overall from public.weekly_logs
   where id = '77777777-7777-4777-8777-777777770001'),
  4.25::numeric,
  'weekly rating calculates and persists the average rubric score'
);

select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999012', true);
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999012","role":"authenticated"}', true);

select throws_ok(
  $placement_test$ select public.rate_weekly_log(
       '77777777-7777-4777-8777-777777770001',
       '{"professionalism":4,"technical_skill":4,"communication":4,"initiative":4}'::jsonb,
       'Unauthorised rating attempt.'
     ) $placement_test$,
  'P0001',
  'Only the assigned university faculty supervisor can rate this weekly report',
  'unassigned faculty cannot rate another supervisor weekly report'
);

-- Prepare a completed four-week fixture and verify the automatic 30/40/30 grade.
reset role;
update public.placements
set start_date = date '2026-01-01',
    end_date = date '2026-01-28'
where id = '66666666-6666-4666-8666-666666660001';

update public.weekly_logs
set status = 'approved',
    rating_scores = '{"professionalism":4,"technical_skill":4,"communication":4,"initiative":4}'::jsonb,
    rating_overall = 4.0,
    rating_comment = 'Consistent weekly performance.',
    rated_by = '99999999-9999-4999-8999-999999999011',
    rated_at = now()
where placement_id = '66666666-6666-4666-8666-666666660001';

insert into public.evaluations (
  id, placement_id, evaluator_id, evaluator_role, type, rubric_scores, comments, overall_score
) values
  (
    '88888888-8888-4888-8888-888888880003',
    '66666666-6666-4666-8666-666666660001',
    '99999999-9999-4999-8999-999999999031',
    'site_supervisor', 'final',
    '{"professionalism":5,"technical_skill":4,"communication":4,"initiative":5}'::jsonb,
    'Final company evaluation for automated grading test.',
    4.5
  ),
  (
    '88888888-8888-4888-8888-888888880004',
    '66666666-6666-4666-8666-666666660001',
    '99999999-9999-4999-8999-999999999011',
    'faculty_supervisor', 'final',
    '{"professionalism":4,"technical_skill":4,"communication":4,"initiative":4}'::jsonb,
    'Final faculty evaluation for automated grading test.',
    4.0
  );

set local role authenticated;
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999011', true);
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999011","role":"authenticated"}', true);

select is(
  public.record_grade(
    '66666666-6666-4666-8666-666666660001',
    'Automated 30/40/30 grading regression test.'
  ),
  84.00::numeric,
  'final grade applies the 30/40/30 weekly, company and faculty weighting'
);

select is(
  (select final_grade from public.placements
   where id = '66666666-6666-4666-8666-666666660001'),
  84.00::numeric,
  'calculated final grade is persisted on the placement'
);

select throws_ok(
  $placement_test$ select public.record_grade(
       '66666666-6666-4666-8666-666666660001',
       'Duplicate grade attempt.'
     ) $placement_test$,
  'P0001',
  'A final grade has already been recorded',
  'completed placement cannot be graded a second time'
);


select * from finish();
rollback;
