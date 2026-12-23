-- A salesperson reads the course pauses of her own students only (my_sales_student_ids, the scope
-- of lessons_sales_read and payments_sales_own_read), and their lessons through those pauses. The
-- sales screens read pauses through the API (service role), which RLS does not narrow.
-- Replaces two policies of 20261028000955; no table, column or row changes.
-- Rollback: recreate both with using ((select public.auth_role()) = 'sales').
set local lock_timeout = '5s';

drop policy if exists course_pauses_sales_read on public.course_pauses;
create policy course_pauses_sales_read on public.course_pauses for select to authenticated
  using ((select public.auth_role()) = 'sales'
         and student_id in (select public.my_sales_student_ids()));

drop policy if exists course_pause_lessons_sales_read on public.course_pause_lessons;
create policy course_pause_lessons_sales_read on public.course_pause_lessons for select to authenticated
  using ((select public.auth_role()) = 'sales'
         and pause_id in (select p.id from public.course_pauses p
                          where p.student_id in (select public.my_sales_student_ids())));
