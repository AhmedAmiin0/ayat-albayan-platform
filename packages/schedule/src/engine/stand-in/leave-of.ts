import { spansOverlap } from '../conflicts/conflicts';
import type { Occurrence } from '../occurrences';

const byStart = <L extends Occurrence & { id: string }>(a: L, b: L): number =>
  a.starts_at.getTime() - b.starts_at.getTime() || a.id.localeCompare(b.id);

/** The earliest leave a lesson overlaps at all, or null: a lesson of two leaves has one row. */
export const leaveOf = <L extends Occurrence & { id: string }>(
  lesson: Occurrence,
  leaves: readonly L[],
): L | null => leaves.filter((leave) => spansOverlap(lesson, leave)).sort(byStart)[0] ?? null;
