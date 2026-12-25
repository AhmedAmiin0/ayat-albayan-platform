import type { Tx } from '../../core/rls';

// Rows of a course pause for course_pause_window: days are counted from today in Riyadh.

interface PauseRow {
  child: string;
  from: number;
  until: number | null;
}

export async function pauseRow(tx: Tx, pause: PauseRow): Promise<string> {
  const [row] = await tx<{ id: string }[]>`insert into public.course_pauses
    (student_id, from_date, until_date, student_status_before)
    select ${pause.child}, today + ${pause.from}::int, today + ${pause.until}::int, 'active'
      from (select (now() at time zone 'Asia/Riyadh')::date as today) d returning id`;
  if (!row) throw new Error('pause not written');
  return row.id;
}

interface Taken {
  cancelled: string[];
  left: string[];
}

export async function pauseWindow(tx: Tx, pause: string): Promise<Taken> {
  const [row] = await tx<{ r: Taken }[]>`select public.course_pause_window(${pause}) as r`;
  if (!row) throw new Error('course_pause_window returned nothing');
  return { cancelled: row.r.cancelled.sort(), left: row.r.left.sort() };
}

/** The lesson and who is on it. */
export async function stateOf(tx: Tx, lesson: string) {
  const [row] = await tx<
    {
      status: string;
      reason: string | null;
      children: { id: string; chargeable: boolean }[];
    }[]
  >`select l.status::text, l.cancel_reason as reason,
      coalesce(jsonb_agg(jsonb_build_object('id', ls.student_id, 'chargeable', ls.chargeable))
        filter (where ls.student_id is not null), '[]') as children
    from public.lessons l left join public.lesson_students ls on ls.lesson_id = l.id
    where l.id = ${lesson} group by l.id`;
  return row;
}

/** What the pause noted, by lesson. */
export async function marksOfPause(tx: Tx, pause: string) {
  const rows = await tx<{ lesson: string; kind: string; before: boolean }[]>`select
    lesson_id as lesson, kind, chargeable_before as before
    from public.course_pause_lessons where pause_id = ${pause}`;
  return Object.fromEntries(rows.map(({ lesson, ...mark }) => [lesson, mark]));
}

/** A message to the family of a child about a lesson. */
export async function familyMessage(
  tx: Tx,
  o: { child: string; lesson: string; status: string },
): Promise<string> {
  const [row] = await tx<{ id: string }[]>`insert into public.messages
    (direction, phone_e164, body, status, guardian_id, lesson_id)
    select 'outbound', g.phone_e164, 'تذكير', ${o.status}::public.message_status, g.id, ${o.lesson}
      from public.students s join public.guardians g on g.id = s.guardian_id
     where s.id = ${o.child} returning id`;
  if (!row) throw new Error('message not written');
  return row.id;
}

export async function leftOn(tx: Tx, lessons: string[]): Promise<string[]> {
  const rows = await tx<{ id: string }[]>`select id from public.messages
    where lesson_id = any(${lessons}::uuid[])`;
  return rows.map((r) => r.id).sort();
}
