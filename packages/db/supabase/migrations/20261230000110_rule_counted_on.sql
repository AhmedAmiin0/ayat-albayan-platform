-- What the lessons of a rule are counted on: the child's private package, or a paid seat in a
-- series (a group course). Every existing rule gets 'package' and behaves as before.
--   schedule_rules.counted_on      readers ask «is it package?», never «is it not seat?», and a
--                                  lesson without a rule answers yes. A rule on a seat holds nobody
--                                  in schedule_rule_students: its children stand on the lessons.
--   schedule_rules.series_id       the group's id. No foreign key: the base knows no group table.
--   schedule_rules.series_title    the name the day page and the report paper print.
--   pay_fixed_minor, pay_head_minor  the teacher's pay for one lesson, in hundredths, for the whole
--                                  lesson or per child on it; both null = the teacher's own rate.
--                                  A package rule has none of the four, a seat rule no package.
--   v_series_lessons               the number of a lesson inside its series; a cancelled or moved
--                                  lesson has none. For the service role only: under row level
--                                  security a reader would count the lessons he may see.
--   schedule_rules_series_fixed    counted_on and series_id never change after the insert: the
--                                  chargeable flag of the lessons already written follows them.
--   schedule_rule_students_package_only  refuses a child on a rule not counted on the package: whose
--                                  student a child is, and what the horizon job writes, is read there.
-- SQL test: e2e/tests/teaching/seat-lessons/rule-counted-on.sql.spec.ts
-- MANUAL ROLLBACK, after the code's and the last of 180, 150, 140, 130, 120 (their functions read
--   these columns). Only while no seat rule has a lesson: without the mark a group lesson is a
--   private one, so it uses up packages and opens files. Once one has, end the seat rules, revert the
--   code alone and leave these files in place; nothing older writes the columns. Then drop trigger
--   schedule_rule_students_package_only on public.schedule_rule_students; drop function
--   public.schedule_rule_students_package_only(); drop trigger schedule_rules_series_fixed on
--   public.schedule_rules; drop function public.schedule_rules_series_fixed(); drop view
--   public.v_series_lessons; alter table public.schedule_rules drop column counted_on, drop column
--   series_id, drop column series_title, drop column pay_fixed_minor, drop column pay_head_minor.

set local lock_timeout = '5s';

alter table public.schedule_rules
  add column counted_on text not null default 'package'
    constraint schedule_rules_counted_on_check check (counted_on in ('package', 'seat')),
  add column series_id uuid,
  add column series_title text
    constraint schedule_rules_series_title_check check (char_length(series_title) <= 80),
  add column pay_fixed_minor int
    constraint schedule_rules_pay_fixed_check check (pay_fixed_minor >= 0),
  add column pay_head_minor int
    constraint schedule_rules_pay_head_check check (pay_head_minor >= 0),
  add constraint schedule_rules_seat_has_series
    check (counted_on <> 'seat' or series_id is not null),
  add constraint schedule_rules_one_pay
    check (pay_fixed_minor is null or pay_head_minor is null),
  add constraint schedule_rules_package_is_plain
    check (counted_on <> 'package'
           or num_nonnulls(series_id, series_title, pay_fixed_minor, pay_head_minor) = 0),
  add constraint schedule_rules_seat_off_package
    check (counted_on = 'package' or num_nonnulls(subscription_id, package) = 0);

create index schedule_rules_series_idx on public.schedule_rules (series_id)
  where series_id is not null;

create function public.schedule_rules_series_fixed() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if new.counted_on is distinct from old.counted_on or new.series_id is distinct from old.series_id then
    raise exception 'series_fixed' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger schedule_rules_series_fixed before update of counted_on, series_id on public.schedule_rules
  for each row execute function public.schedule_rules_series_fixed();

create function public.schedule_rule_students_package_only() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.schedule_rules r
              where r.id = new.rule_id and r.counted_on <> 'package') then
    raise exception 'series_rule' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger schedule_rule_students_package_only
  before insert or update of rule_id on public.schedule_rule_students
  for each row execute function public.schedule_rule_students_package_only();

create view public.v_series_lessons with (security_invoker = true) as
  select l.id as lesson_id, r.series_id,
         row_number() over (partition by r.series_id order by l.starts_at, l.id)::int as n
  from public.schedule_rules r
  join public.lessons l on l.rule_id = r.id
  where r.series_id is not null
    and l.status not in ('cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled');

revoke all on public.v_series_lessons from anon, authenticated;
