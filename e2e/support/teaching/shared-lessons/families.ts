import type { Tx } from '../../core/rls';
import { childRow, packageBalance, packageRow, ruleRow, siblingRow, teacherRow } from '../lesson-rows';
import { reportedLesson } from '../seat-lessons';
import type { Families, Told } from './families.types';

// A lesson on a package, an hour ago, whose students belong to different families; the rate of the
// teacher for it is 70.

/** `brothers`: that many more children of the first family; the last child is of another one. */
export async function twoFamilies(tx: Tx, brothers = 0): Promise<Families> {
  const teacher = await teacherRow(tx, { rate45: 70 });
  const first = await childRow(tx);
  const children = [first];
  for (let i = 0; i < brothers; i += 1) children.push(await siblingRow(tx, first));
  children.push(await childRow(tx));
  const packages = [];
  for (const child of children)
    packages.push(await packageRow(tx, { child, startsIn: -7, total: 8 }));
  const rule = await ruleRow(tx, { teacher, package: '8' });
  const lesson = await reportedLesson(tx, { teacher, rule, children });
  return { teacher, lesson, packages };
}

export async function toldOf(tx: Tx, { lesson }: Families): Promise<Told> {
  const [row] = await tx<(Omit<Told, 'children'> & { rows: Record<string, Told['children'][0]> })[]>`
    select l.status::text,
      (select e.amount::text from public.teacher_session_earnings e where e.lesson_id = l.id) as pays,
      (select jsonb_object_agg(ls.student_id, jsonb_build_array(ls.attendance, ls.chargeable))
         from public.lesson_students ls where ls.lesson_id = l.id) as rows
    from public.lessons l where l.id = ${lesson.id}`;
  if (!row) throw new Error('no such lesson');
  const children = lesson.reports.map((r) => row.rows[r.child] ?? [null, false]);
  return { status: row.status, pays: row.pays, children: children as Told['children'] };
}

export async function usedOf(tx: Tx, { packages }: Families): Promise<(number | undefined)[]> {
  const used = [];
  for (const id of packages) used.push((await packageBalance(tx, id))?.used);
  return used;
}

/** One change of the lesson through apply_lesson_changes, from the status it has now. */
export async function changeLesson(tx: Tx, { lesson }: Families, change: object): Promise<void> {
  const [now] = await tx<{ status: string }[]>`select status::text from public.lessons
    where id = ${lesson.id}`;
  const p = {
    actor: null,
    changes: [{ id: lesson.id, from_status: now?.status ?? '', ...change }],
  };
  await tx`select public.apply_lesson_changes(${tx.json(p)})`;
}

/** A cancel from the page of this leave, as the api sends it. */
export async function cancelInLeave(tx: Tx, { lesson }: Families, leave: string): Promise<void> {
  const p = {
    actor: null,
    waiting_in_leave: { lesson_id: lesson.id, time_off_id: leave },
    changes: [
      { id: lesson.id, from_status: 'scheduled', to_status: 'cancelled_by_teacher', chargeable: false },
    ],
  };
  await tx`select public.apply_lesson_changes(${tx.json(p)})`;
}

/** The job for ended lessons: it closes the lesson while it is open and marks no child. */
export async function settleItself(
  tx: Tx,
  families: Families,
  to: 'completed' | 'no_show' = 'completed',
): Promise<void> {
  const { status } = await toldOf(tx, families);
  if (status === 'scheduled') await changeLesson(tx, families, { to_status: to });
}

/** edit_lesson_time, a day later. */
export const anotherTime = (tx: Tx, { lesson }: Families) =>
  tx`select public.edit_lesson_time(jsonb_build_object('lesson_id', l.id,
      'from', jsonb_build_object('status', l.status, 'starts_at', l.starts_at, 'ends_at', l.ends_at),
      'to', jsonb_build_object('starts_at', l.starts_at + interval '1 day',
                               'ends_at', l.ends_at + interval '1 day')))
    from public.lessons l where l.id = ${lesson.id}`;
