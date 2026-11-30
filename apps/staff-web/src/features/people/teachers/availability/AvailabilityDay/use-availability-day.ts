import { useId, useState, type FocusEvent } from 'react';
import { t, useClock } from '@ab/web-kit';
import {
  addRange,
  dayProblem,
  problemIndex,
  removeRange,
  updateRange,
  type Range,
} from '@/features/people/teachers/availability/grid';
import type { AvailabilityDayProps } from './AvailabilityDay.types';
import { problemText } from './problem-text';
import { dayRowClass } from './week-classes';

export function useAvailabilityDay({ day, ranges, now, onChange }: AvailabilityDayProps) {
  const dayName = t.enums.weekday[day];
  const clock = useClock();
  const problem = dayProblem(ranges);
  const bad = problemIndex(ranges);
  const invalid = problem === 'endBeforeStart' ? 'end' : 'start';
  const [editing, setEditing] = useState<number | null>(null);
  return {
    dayName,
    errorId: useId(),
    today: now !== null,
    rowClass: dayRowClass(problem, now !== null),
    problemLine: problem ? problemText(problem, ranges, clock) : undefined,
    addLabel: `${t.availability.addSlot} ${dayName}`,
    editing,
    invalidAt: (i: number) => (problem && i === bad ? invalid : null),
    focus: (i: number) => setEditing(i),
    // Focus moving between the two selects of one range must not clear the band.
    leave: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setEditing(null);
    },
    change: (i: number, patch: Partial<Range>) => onChange(updateRange(ranges, i, patch)),
    remove: (i: number) => {
      setEditing(null);
      onChange(removeRange(ranges, i));
    },
    add: () => onChange(addRange(ranges)),
  };
}
