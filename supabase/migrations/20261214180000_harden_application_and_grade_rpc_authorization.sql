-- Phase 2 authorization hardening: make role checks fail closed for
-- authenticated JWTs whose profile is suspended, archived, or inactive.
-- Preserve the intended authenticated workflow API; do not blanket-revoke
-- SECURITY DEFINER access from legitimate application callers.

create or replace function public.accept_application(
  p_application_id uuid,
  p_site_supervisor_id uuid,
  p_start_date date,
  p_end_date date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_app public.applications%rowtype;
  v_posting public.job_postings%rowtype;
  v_supervisor public.profiles%rowtype;
  v_company_name text;
  v_placement_id uuid;
begin
  if public.auth_role() is distinct from 'company_admin'::public.user_role
     and public.auth_role() is distinct from 'site_supervisor'::public.user_role then
    raise exception 'Not authorized to accept applications';
  end if;

  select * into v_app from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'Application not found';
  end if;

  select * into v_posting from public.job_postings where id = v_app.posting_id;
  if v_posting.company_id is distinct from public.auth_company_id() then
    raise exception 'Not authorized to accept applications';
  end if;

  if v_app.status not in ('submitted', 'under_review', 'shortlisted') then
    raise exception 'Application cannot be accepted in its current state';
  end if;

  select * into v_supervisor from public.profiles where id = p_site_supervisor_id;
  if not found
     or v_supervisor.company_id is distinct from v_posting.company_id
     or v_supervisor.role not in ('site_supervisor', 'company_admin') then
    raise exception 'Select a valid site supervisor for this company';
  end if;

  if p_start_date is null or p_end_date is null or p_end_date <= p_start_date then
    raise exception 'End date must be after the start date';
  end if;

  update public.applications
    set status = 'rejected',
        rejection_reason = 'Student accepted another opportunity',
        reviewed_by = auth.uid(),
        reviewed_at = pg_catalog.now()
    where student_id = v_app.student_id
      and id <> v_app.id
      and status in ('submitted', 'under_review', 'shortlisted');

  update public.applications
    set status = 'accepted',
        rejection_reason = null,
        reviewed_by = auth.uid(),
        reviewed_at = pg_catalog.now()
    where id = v_app.id;

  insert into public.placements (
    application_id, student_id, university_id, company_id, posting_id,
    site_supervisor_id, start_date, end_date, status
  )
  values (
    v_app.id, v_app.student_id, v_app.university_id, v_app.company_id, v_app.posting_id,
    p_site_supervisor_id, p_start_date, p_end_date, 'active'
  )
  returning id into v_placement_id;

  select name into v_company_name from public.companies where id = v_posting.company_id;

  perform public.notify_user(
    v_app.student_id,
    'Application accepted',
    'You have been accepted for ' || v_posting.title || ' at ' || coalesce(v_company_name, 'the company') || '.',
    '/placements/' || v_placement_id
  );
  perform public.notify_user(
    p_site_supervisor_id,
    'New intern assigned',
    'A student has been placed under your supervision.',
    '/placements/' || v_placement_id
  );

  insert into public.notifications (user_id, title, body, link)
  select id,
         'New placement recorded',
         'A student from your university has been placed at ' || coalesce(v_company_name, 'a company') || '.',
         '/placements/' || v_placement_id
  from public.profiles
  where role = 'coordinator' and university_id = v_app.university_id;

  return v_placement_id;
end;
$function$;

create or replace function public.review_application(
  p_application_id uuid,
  p_status public.application_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_app public.applications%rowtype;
  v_title text;
begin
  if public.auth_role() is distinct from 'company_admin'::public.user_role
     and public.auth_role() is distinct from 'site_supervisor'::public.user_role then
    raise exception 'Not authorized to review applications';
  end if;

  select * into v_app from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'Application not found';
  end if;

  if v_app.company_id is distinct from public.auth_company_id() then
    raise exception 'Not authorized to review applications';
  end if;

  if v_app.status in ('accepted', 'rejected') then
    raise exception 'This application is already closed';
  end if;

  if p_status not in ('under_review', 'shortlisted', 'rejected') then
    raise exception 'Invalid application status transition';
  end if;

  update public.applications
    set status = p_status,
        rejection_reason = case when p_status = 'rejected' then coalesce(nullif(p_reason, ''), 'Not selected') else null end,
        reviewed_by = auth.uid(),
        reviewed_at = pg_catalog.now()
    where id = p_application_id;

  select title into v_title from public.job_postings where id = v_app.posting_id;

  perform public.notify_user(
    v_app.student_id,
    'Application update',
    'Your application for ' || coalesce(v_title, 'a role') || ' is now ' || pg_catalog.replace(p_status::text, '_', ' ') || '.',
    '/applications'
  );
end;
$function$;

create or replace function public.record_grade(
  p_placement_id uuid,
  p_grade numeric,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_placement public.placements%rowtype;
begin
  select * into v_placement
  from public.placements
  where id = p_placement_id
  for update;

  if not found then
    raise exception 'Placement not found';
  end if;

  if public.auth_role() is distinct from 'faculty_supervisor'::public.user_role
     or v_placement.faculty_supervisor_id is distinct from auth.uid() then
    raise exception 'Only the assigned university faculty supervisor can record the official final grade';
  end if;

  if p_grade is null or p_grade < 0 or p_grade > 100 then
    raise exception 'Grade must be between 0 and 100';
  end if;

  if not exists (select 1 from public.weekly_logs where placement_id = p_placement_id) then
    raise exception 'At least one weekly report must be submitted and approved before final grading';
  end if;

  if exists (
    select 1 from public.weekly_logs
    where placement_id = p_placement_id and status <> 'approved'
  ) then
    raise exception 'All weekly reports must be approved before recording the final grade';
  end if;

  update public.placements
  set final_grade = p_grade,
      grade_notes = p_notes,
      graded_by = auth.uid(),
      graded_at = pg_catalog.now()
  where id = p_placement_id;

  perform public.notify_user(
    v_placement.student_id,
    'Final grade recorded',
    'Your official internship grade has been recorded.',
    '/placements/' || p_placement_id
  );
end;
$function$;

-- These RPCs intentionally serve authenticated workflow users and the
-- trusted service role. PUBLIC and anon are not intended callers.
revoke all on function public.accept_application(uuid, uuid, date, date) from public, anon;
revoke all on function public.review_application(uuid, public.application_status, text) from public, anon;
revoke all on function public.record_grade(uuid, numeric, text) from public, anon;

grant execute on function public.accept_application(uuid, uuid, date, date) to authenticated, service_role;
grant execute on function public.review_application(uuid, public.application_status, text) to authenticated, service_role;
grant execute on function public.record_grade(uuid, numeric, text) to authenticated, service_role;
