import { randomUUID } from 'node:crypto';
import { iso, MIN } from '../edit-time';
import type { Tx } from '../core/rls';

// Rows and calls for the stand-in*.sql.spec.ts and leaves-with-open-lessons.sql.spec.ts specs
// (docs/83-hr.md §5), written as the owner role inside a rolled-back transaction. The teachers are
// new ones of e2e/support/people/hr.ts, so no other spec's lesson can clash with theirs.

type Status = 'scheduled' | 'confirmed' | 'completed' | 'late' | 'cancelled_by_admin';

interface NewLesson {
  teacher: string;
  at: number;
  minutes?: number;
  status?: Status;
  confirmedBy?: string;
  student?: string;
}

const idIn = (rows: readonly { id: string }[]): string => {
  const [row] = rows;
  if (!row) throw new Error('row not written');
  return row.id;
};

/** One lesson of 45 minutes; `confirmedBy` also writes the teacher's own «will attend». */
export async function lessonAt(tx: Tx, input: NewLesson): Promise<string> {
  const by = input.confirmedBy ?? null;
  const at = by === null ? null : iso(Date.now());
  const id = idIn(
    await tx<{ id: string }[]>`insert into public.lessons (teacher_id, starts_at, ends_at, status,
        confirmed_at, confirmed_by, teacher_confirmed_at, teacher_confirmed_by)
      values (${input.teacher}, ${iso(input.at)},
        ${iso(input.at + (input.minutes ?? 45) * MIN)},
        ${input.status ?? 'scheduled'}::public.lesson_status, ${at}, ${by}, ${at}, ${by})
      returning id`,
  );
  if (input.student !== undefined) {
    await tx`insert into public.lesson_students (lesson_id, student_id)
      values (${id}, ${input.student})`;
  }
  return id;
}

export async function leave(
  tx: Tx,
  input: { teacher: string; from: number; to: number },
): Promise<string> {
  return idIn(
    await tx<{ id: string }[]>`insert into public.teacher_time_off (teacher_id, starts_at, ends_at)
      values (${input.teacher}, ${iso(input.from)}, ${iso(input.to)}) returning id`,
  );
}

interface Move {
  lesson: string;
  /** Null: the call closes nothing. */
  fromStatus: Status | null;
  teacher: string;
  at: number;
  keepConfirmed?: boolean;
  standInFor?: string;
  /** Answered on the page of this leave. */
  inLeave?: string;
  /** Another function in place of apply_lesson_changes, with its schema. */
  through?: string;
}

/** apply_lesson_changes as the API calls it for one lesson; answers the new lesson's id. */
export async function moveLesson(tx: Tx, move: Move): Promise<string> {
  const id = randomUUID();
  const closing = {
    id: move.lesson,
    from_status: move.fromStatus,
    to_status: 'rescheduled',
    chargeable: false,
  };
  const p = {
    actor: null,
    changes: move.fromStatus === null ? [] : [closing],
    ...(move.inLeave === undefined
      ? {}
      : { waiting_in_leave: { lesson_id: move.lesson, time_off_id: move.inLeave } }),
    lessons: [
      {
        id,
        rule_id: null,
        teacher_id: move.teacher,
        starts_at: iso(move.at),
        ends_at: iso(move.at + 45 * MIN),
        meeting_link: null,
        override_reason: null,
        rescheduled_from_id: move.lesson,
        student_ids: [],
        ...(move.keepConfirmed === undefined ? {} : { keep_confirmed: move.keepConfirmed }),
        ...(move.standInFor === undefined ? {} : { stand_in_for: move.standInFor }),
      },
    ],
  };
  await tx`select ${tx(move.through ?? 'public.apply_lesson_changes')}(${tx.json(p)})`;
  return id;
}

interface LessonState {
  status: string;
  confirmed_at: Date | null;
  confirmed_by: string | null;
  teacher_confirmed_at: Date | null;
  stand_in_for: string | null;
}

export async function stateOf(tx: Tx, lesson: string): Promise<LessonState> {
  const [row] = await tx<LessonState[]>`select status::text as status, confirmed_at, confirmed_by,
      teacher_confirmed_at, stand_in_for
    from public.lessons where id = ${lesson}`;
  if (!row) throw new Error('lesson missing');
  return row;
}

interface OpenLeave {
  leave: string;
  lessons: string[];
  next_at: Date;
}

/** leaves_with_open_lessons for one leave, or for every leave of these teachers. */
export const openLeaves = (tx: Tx, input: { teachers: string[]; leave?: string }) =>
  tx<OpenLeave[]>`select time_off_id as leave, to_json(lesson_ids) as lessons, next_at
    from public.leaves_with_open_lessons(${input.leave ?? null})
    where teacher_id in ${tx(input.teachers)}`;

/** keep_lesson_in_leave as the API calls it; without `seen`, as an older app. Its one word. */
export async function keepInLeave(
  tx: Tx,
  input: { lesson: string; leave: string; seen?: number },
): Promise<string> {
  const seen = input.seen === undefined ? null : iso(input.seen);
  const [row] = await tx<{ answer: string }[]>`
    select public.keep_lesson_in_leave(${input.lesson}, ${input.leave}, null, ${seen}) as answer`;
  if (!row) throw new Error('no answer');
  return row.answer;
}
