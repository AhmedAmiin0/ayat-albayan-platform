import { z } from 'zod';
import type { Tx } from '../../core/rls';
import type { SharedWorld } from './lesson-places.types';

// Who stands in the way of a course, and the detail a refusal carries (migration 20261230000120).

type Flow = 'stop' | 'change' | 'pause' | 'cancel';

interface Tie {
  student_id: string;
  starts_at: string | null;
}

interface TieAsk {
  sub: string;
  flow: Flow;
}

/** With the lesson to open; no lesson while that student is paused. */
export async function tieOf(tx: Tx, ask: TieAsk): Promise<Tie | null> {
  const [row] = await tx<{ tie: Tie | null }[]>`select
    public.course_tie(${ask.sub}, ${ask.flow}) as tie`;
  return row?.tie ?? null;
}

/** The student the office is told to take off first; null while nothing is shared. */
export const tiedTo = async (tx: Tx, ask: TieAsk): Promise<string | null> =>
  (await tieOf(tx, ask))?.student_id ?? null;

/** What is left to book of the package; null for a student never on another's course. */
export async function toBook(tx: Tx, student: string, sub: string): Promise<number | null> {
  const [row] = await tx<{ n: number | null }[]>`select
    public.package_to_book(${student}, ${sub}) as n`;
  return row?.n ?? null;
}

/** The package's lessons on another's course; `from`: the day a change starts, days from today. */
export async function elsewhere(tx: Tx, sub: string, from = 365): Promise<number | undefined> {
  const [row] = await tx<{ n: number }[]>`select public.lessons_elsewhere(${sub},
    (now() at time zone 'Asia/Riyadh')::date + ${from}::int) as n`;
  return row?.n;
}

/** The first two lessons are over and were held. */
export const heldTwo = (tx: Tx, w: SharedWorld) => tx`update public.lessons
  set starts_at = starts_at - interval '21 days', ends_at = ends_at - interval '21 days',
      status = 'completed' where id in ${tx(w.lessons.slice(0, 2))}`;

const raised = z.object({ message: z.string(), detail: z.string().optional() });

/** The code and the detail of a refusal; 'ok' when it was none. */
export async function refusalOf(tx: Tx, run: (sp: Tx) => PromiseLike<unknown>) {
  const caught = await tx
    .savepoint(async (sp) => run(sp))
    .then(
      () => ({ message: 'ok', detail: undefined }),
      (error: unknown) => raised.parse(error),
    );
  const [student = '', at = ''] = (caught.detail ?? '').split('|');
  return { code: caught.message, detail: { student_id: student || null, starts_at: at || null } };
}

interface Report {
  lesson: string;
  student: string;
  status: 'draft' | 'submitted';
}

export async function reportRow(tx: Tx, w: SharedWorld, r: Report): Promise<void> {
  const sent = r.status === 'submitted';
  await tx`insert into public.lesson_reports
    (lesson_id, student_id, teacher_id, status, attendance, submitted_at, version)
    values (${r.lesson}, ${r.student}, ${w.teacher}, ${r.status}, ${sent ? 'on_time' : null},
      ${sent ? new Date() : null}, ${sent ? 1 : 0})`;
}

/** A receipt of the rule as a booking stores the first family's: without a family. */
export async function receiptOf(tx: Tx, w: SharedWorld, tag: string): Promise<string> {
  const [row] = await tx<{ id: string }[]>`insert into public.invoices
    (rule_id, kind, storage_path, mime, size_bytes, source, client_request_id)
    values (${w.rule}, 'package', ${`places/${tag}-${w.rule}.png`}, 'image/png', 10, 'upload',
      gen_random_uuid()) returning id`;
  return row?.id ?? '';
}

/** Whose the receipt is: one of the two students, or null while no family is named. */
export async function receiptFamily(tx: Tx, id: string): Promise<string[] | null> {
  const rows = await tx<{ family: string | null; child: string | null }[]>`select
      i.guardian_id as family, s.id as child
    from public.invoices i left join public.students s on s.guardian_id = i.guardian_id
    where i.id = ${id}`;
  return rows[0]?.family ? rows.map((r) => r.child ?? '') : null;
}
