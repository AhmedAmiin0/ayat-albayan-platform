-- A function without a pinned search_path resolves names through the caller's path, so a caller
-- who controls an earlier schema could swap in their own table or function. These bodies name
-- every table with its schema (built-ins live in pg_catalog, searched first), so an empty path
-- changes nothing they do. wa_import exists only in production (a one-off chat import made by
-- hand): its functions are pinned where they exist, and ingest keeps public for its unqualified
-- messages, leads and guardians.
--
-- The RLS helpers below are SECURITY DEFINER and were callable by signed-out (anon) callers
-- through /rest/v1/rpc. No policy that uses them applies to anon or public, the API reads with
-- the service role, and Postgres checks EXECUTE on a trigger function only when the trigger is
-- created, never when it fires: taking it from anon changes no request the platform makes.
--
-- MANUAL ROLLBACK:
--   alter function public.set_updated_at() reset search_path;
--   alter function public.custom_access_token_hook(jsonb) reset search_path;
--   alter function wa_import.wamid(text, boolean, text) reset search_path;
--   alter function wa_import.ingest(jsonb) reset search_path;
--   grant execute on function public.<each helper below> to public, anon;

alter function public.set_updated_at() set search_path = '';
alter function public.custom_access_token_hook(jsonb) set search_path = '';

do $$
begin
  if to_regprocedure('wa_import.wamid(text, boolean, text)') is not null then
    execute 'alter function wa_import.wamid(text, boolean, text) set search_path = ''''';
  end if;
  if to_regprocedure('wa_import.ingest(jsonb)') is not null then
    execute 'alter function wa_import.ingest(jsonb) set search_path = public, pg_temp';
  end if;
end
$$;

revoke execute on function public.auth_role() from public, anon;
grant execute on function public.auth_role() to authenticated, service_role;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
revoke execute on function public.is_my_assisted_lesson(uuid) from public, anon;
grant execute on function public.is_my_assisted_lesson(uuid) to authenticated, service_role;
revoke execute on function public.is_my_lesson(uuid) from public, anon;
grant execute on function public.is_my_lesson(uuid) to authenticated, service_role;
revoke execute on function public.is_my_report(uuid) from public, anon;
grant execute on function public.is_my_report(uuid) to authenticated, service_role;
revoke execute on function public.is_my_report_pdf(text) from public, anon;
grant execute on function public.is_my_report_pdf(text) to authenticated, service_role;
revoke execute on function public.my_assisted_student_ids() from public, anon;
grant execute on function public.my_assisted_student_ids() to authenticated, service_role;
revoke execute on function public.my_teacher_id() from public, anon;
grant execute on function public.my_teacher_id() to authenticated, service_role;
revoke execute on function public.payments_assistant_commission() from public, anon;
grant execute on function public.payments_assistant_commission() to authenticated, service_role;
revoke execute on function public.report_of_path(text) from public, anon;
grant execute on function public.report_of_path(text) to authenticated, service_role;
revoke execute on function public.students_brought_guard() from public, anon;
grant execute on function public.students_brought_guard() to authenticated, service_role;
revoke execute on function public.subscriptions_assistant_commission() from public, anon;
grant execute on function public.subscriptions_assistant_commission() to authenticated, service_role;
