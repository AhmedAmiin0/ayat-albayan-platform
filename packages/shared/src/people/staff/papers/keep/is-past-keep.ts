import { shiftCalendarMonths } from '@ab/time';
import { hasLeft, type AcademyClock } from '../last-day';
import type { StaffPaperKind } from '../paper-kinds';

/**
 * Whether deleting a paper of this kind is proposed (docs/81-hr.md §6): from the day after its
 * months since the last day of work. Without months it is kept for good, and nobody who still
 * works has such a paper.
 */
export function isPastKeep(
  { keep_months }: Pick<StaffPaperKind, 'keep_months'>,
  { ended_on }: { ended_on: string | null },
  clock: AcademyClock,
): boolean {
  if (keep_months === null || ended_on === null) return false;
  return hasLeft({ ended_on: shiftCalendarMonths(ended_on, keep_months) }, clock);
}
