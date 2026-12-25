import type { Tx } from '../../core/rls';
import type { DayTime } from './lesson-rows.types';

// Instants are kept as the database's own text: now() stands still inside a transaction, so a
// lesson can sit exactly on the edge a function compares with.

const RIYADH = 'Asia/Riyadh';

/** now() moved by an interval such as `-90 days -1 second`. */
export async function moment(tx: Tx, offset: string): Promise<string> {
  const [row] = await tx<{ at: string }[]>`select (now() + ${offset}::text::interval)::text as at`;
  if (!row) throw new Error('no moment');
  return row.at;
}

/** A local wall clock on a day counted from today. */
export async function dayAt(tx: Tx, { day, time, tz = RIYADH }: DayTime): Promise<string> {
  const [row] = await tx<{ at: string }[]>`select
    (((now() at time zone ${tz}::text)::date + ${day}::int + ${time}::text::time)
      at time zone ${tz}::text)::text as at`;
  if (!row) throw new Error('no day');
  return row.at;
}

/** The start of a 45-minute lesson that ended the moment unreported lessons began to count. */
export async function endedAtCutoff(tx: Tx, offset = '0 seconds'): Promise<string> {
  const [row] = await tx<{ at: string }[]>`select (public.lesson_outcomes_since()
    - interval '45 minutes' + ${offset}::text::interval)::text as at`;
  if (!row) throw new Error('no cutoff');
  return row.at;
}

export async function lessonStatuses(tx: Tx): Promise<string[]> {
  const rows = await tx<
    { status: string }[]
  >`select unnest(enum_range(null::public.lesson_status))::text as status`;
  return rows.map((r) => r.status);
}

/** Every status a package can have but `cancelled`, which takes it out of the count. */
export async function openPackageStatuses(tx: Tx): Promise<string[]> {
  const rows = await tx<{ status: string }[]>`select s::text as status
    from unnest(enum_range(null::public.subscription_status)) s where s <> 'cancelled'`;
  return rows.map((r) => r.status);
}
