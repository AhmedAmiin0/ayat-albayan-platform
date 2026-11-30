import { hhmmText, t, type Clock } from '@ab/web-kit';
import type { Range } from '@/features/people/teachers/availability/grid';
import { overlaps } from '@/features/people/teachers/availability/track';

/** One inline run (docs/07 §14.3). */
export function problemText(
  problem: 'endBeforeStart' | 'overlap',
  ranges: readonly Range[],
  clock: Clock,
): string {
  if (problem === 'endBeforeStart') return t.common.endBeforeStart;
  const clash = overlaps(ranges)[0];
  if (!clash) return t.availability.overlap;
  const span = t.availability.overlapSpan
    .replace('{from}', hhmmText(clash.start, clock))
    .replace('{to}', hhmmText(clash.end, clock));
  return `${t.availability.overlap}${t.common.listSeparator}${span}`;
}
