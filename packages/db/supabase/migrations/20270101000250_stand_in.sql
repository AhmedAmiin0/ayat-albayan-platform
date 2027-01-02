-- module: hr
-- A stand-in for one lesson (docs/83-hr.md §5.4).
--
-- 1. lessons.stand_in_for: the regular teacher of a lesson that another teacher holds this once;
--    null = the present teacher is the regular one. Only the API marks a new stand-in, while the
--    part is on; another teacher without the mark (a new trial date) stays a lasting choice.
--    No foreign key: a second one from lessons to teachers would make every read that embeds a
--    lesson's teacher ambiguous for PostgREST. Teachers with lessons are never deleted.
-- 2. lessons_stand_in_inherit: a lesson moved again keeps its regular teacher, also when a second
--    stand-in takes it, and a lesson given back holds none.
-- 3. lessons_stand_in_tell: a new stand-in is a domain event (one a lesson, by its derived id)
--    and a broadcast of the same ids to the staff's open pages. A broadcast that fails is only a
--    warning: it never stops the booking.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback, and after 20270101000280 and then 20270101000260 are
--   rolled back, whose functions read the column): drop the
--   triggers lessons_stand_in_inherit and lessons_stand_in_tell on lessons, then the functions of
--   the same names, the index lessons_stand_in_for_idx and the column lessons.stand_in_for.

set local lock_timeout = '5s';

alter table public.lessons add column if not exists stand_in_for uuid;
comment on column public.lessons.stand_in_for is
  'The regular teacher while a stand-in holds this lesson; null = the present one. No foreign key.';
create index if not exists lessons_stand_in_for_idx on public.lessons (stand_in_for, starts_at)
  where stand_in_for is not null;

create or replace function public.lessons_stand_in_inherit() returns trigger
  language plpgsql set search_path = '' as $$
declare
  v_regular uuid;
  v_teacher uuid;
begin
  select l.stand_in_for, l.teacher_id into v_regular, v_teacher
    from public.lessons l where l.id = new.rescheduled_from_id;
  if new.stand_in_for is not null or new.teacher_id = v_teacher then
    new.stand_in_for := nullif(coalesce(v_regular, new.stand_in_for), new.teacher_id);
  end if;
  return new;
end $$;
revoke execute on function public.lessons_stand_in_inherit() from public, anon, authenticated;

drop trigger if exists lessons_stand_in_inherit on public.lessons;
create trigger lessons_stand_in_inherit before insert on public.lessons
  for each row when (new.rescheduled_from_id is not null or new.stand_in_for is not null)
  execute function public.lessons_stand_in_inherit();

create or replace function public.lessons_stand_in_tell() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_ids jsonb;
begin
  -- The leave is the former teacher's, the earliest one when two overlap the lesson.
  select jsonb_build_object('lesson_id', new.id, 'from_lesson_id', l.id, 'time_off_id', (
           select o.id from public.teacher_time_off o
            where o.teacher_id = l.teacher_id
              and o.starts_at < l.ends_at and o.ends_at > l.starts_at
            order by o.starts_at, o.id limit 1))
    into v_ids
    from public.lessons l
   where l.id = new.rescheduled_from_id and l.teacher_id <> new.teacher_id;
  if v_ids is null then
    return null;
  end if;
  perform public.enqueue_domain_event('lesson.stand_in_set', v_ids,
    public.domain_event_id('lesson.stand_in_set:' || new.id::text));
  begin
    if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
      perform realtime.send(jsonb_build_object('kind', 'lesson.stand_in_set', 'payload', v_ids),
        'stand_in_changed', 'inbox:staff', true);
    end if;
  exception when others then
    raise warning 'lessons_stand_in_tell %: % (%)', new.id, sqlerrm, sqlstate;
  end;
  return null;
end $$;
revoke execute on function public.lessons_stand_in_tell() from public, anon, authenticated;

drop trigger if exists lessons_stand_in_tell on public.lessons;
create trigger lessons_stand_in_tell after insert on public.lessons
  for each row when (new.stand_in_for is not null and new.rescheduled_from_id is not null)
  execute function public.lessons_stand_in_tell();
