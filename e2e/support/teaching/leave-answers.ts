import type { Tx } from '../core/rls';

// Answers «as usual» and what they leave to the outcome job, for the specs of a leave's lessons
// (docs/81-hr.md §5.2, §5.8), inside a rolled-back transaction.

/** The answer «as usual» for a lesson and the days of this leave, `hoursAgo` hours before now. */
export const keptAsUsual = (tx: Tx, input: { lesson: string; leave: string; hoursAgo: number }) =>
  tx`insert into public.audit_log (entity, entity_id, action, after, at)
    select 'lessons', l.id, 'kept_in_leave',
           jsonb_build_object('time_off_id', o.id, 'lesson_starts_at', l.starts_at,
                              'leave_starts_at', o.starts_at, 'leave_ends_at', o.ends_at),
           now() - make_interval(hours => ${input.hoursAgo})
      from public.lessons l, public.teacher_time_off o
     where l.id = ${input.lesson} and o.id = ${input.leave}`;

/** Of these lessons, the ones lessons_undecided_in_leave keeps from the outcome job, by id. */
export async function undecidedOf(tx: Tx, lessons: string[]): Promise<string[]> {
  const rows = await tx<{ id: string }[]>`select id
    from public.lessons_undecided_in_leave(${lessons}::uuid[]) as id`;
  return rows.map((row) => row.id).sort();
}
