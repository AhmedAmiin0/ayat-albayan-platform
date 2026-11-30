import { cn } from '@ab/web-kit';
import type { DayProblem } from '@/features/people/teachers/availability/grid';

/** Shared by the header row and every day row so the columns line up (container queries). */
export const weekRowClass =
  'grid grid-cols-1 @min-[640px]:grid-cols-[92px_minmax(0,1fr)] @min-[1000px]:grid-cols-[92px_452px_minmax(0,1fr)]';
export const cellClass =
  'flex min-w-0 items-center px-0 py-1.5 @min-[640px]:px-2.5 @min-[640px]:py-[9px]';
export const trackCellClass = cn(
  cellClass,
  'pb-3 @min-[640px]:col-start-2 @min-[1000px]:col-start-3 @min-[1000px]:row-start-1',
);

const PROBLEM_TINT = '@min-[640px]:bg-danger-soft/55';
const TODAY_TINT = '@min-[640px]:bg-gold-wash/40';

/** A day with a problem is tinted red, today gold; a problem wins over today. */
export function dayRowClass(problem: DayProblem, today: boolean): string {
  const tint = problem ? PROBLEM_TINT : today && TODAY_TINT;
  return cn(weekRowClass, 'border-t border-rule', tint);
}
