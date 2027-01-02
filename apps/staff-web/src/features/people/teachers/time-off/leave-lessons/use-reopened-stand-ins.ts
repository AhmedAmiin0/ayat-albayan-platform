import type { TimeOff } from '@ab/shared';
import { isCounting, useTouchedRead } from './use-touched-read';

type Days = Pick<TimeOff, 'starts_at' | 'ends_at'>;

interface Shortening {
  /** The entry as it is saved now; absent for a new one. */
  off: Days | undefined;
  /** What is typed; null while it is no span. */
  typed: Days | null;
}

/** The days of the entry that stay closed; null when none does. */
function staying({ off, typed }: { off: Days; typed: Days }): Days | null {
  const from = Math.max(Date.parse(off.starts_at), Date.parse(typed.starts_at));
  const to = Math.min(Date.parse(off.ends_at), Date.parse(typed.ends_at));
  return from < to
    ? { starts_at: new Date(from).toISOString(), ends_at: new Date(to).toISOString() }
    : null;
}

const lengthOf = (days: Days | null): number =>
  days === null ? 0 : Date.parse(days.ends_at) - Date.parse(days.starts_at);

type Read = ReturnType<typeof useTouchedRead>;

const NOT_ASKED = { stand_ins: 0 };
/** Undefined: not known (yet), and then nothing is said. */
const standInsOf = (read: Read) => (read === null ? NOT_ASKED : read.data)?.stand_ins;

function leftBehind(before: Read, after: Read): number {
  const all = standInsOf(before);
  const staying = standInsOf(after);
  return all === undefined || staying === undefined ? 0 : all - staying;
}

const cutOf = ({ off, typed }: Shortening): { before: Days; after: Days | null } | null => {
  if (!off || !typed) return null;
  const after = staying({ off, typed });
  return lengthOf(after) < lengthOf(off) ? { before: off, after } : null;
};

/**
 * How many lessons stay with a stand-in on the days that open again when an entry is made shorter
 * (docs/83-hr.md §5.1): those of its days now, without those of the days that stay closed.
 */
export function useReopenedStandIns(teacherId: string, days: Shortening) {
  const cut = cutOf(days);
  const before = useTouchedRead(teacherId, cut?.before ?? null);
  const after = useTouchedRead(teacherId, cut?.after ?? null);
  return { reading: isCounting(before) || isCounting(after), count: leftBehind(before, after) };
}
