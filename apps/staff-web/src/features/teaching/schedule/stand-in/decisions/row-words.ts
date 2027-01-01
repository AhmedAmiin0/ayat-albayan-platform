import type { StandInRow } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import { t, type Clock } from '@ab/web-kit';
import { studentNames } from '@/features/teaching/schedule/lesson/lessons';
import type { RowNames, StandInPerson } from './decisions.types';

const S = t.hr.standIn;
type ZonedClock = Clock & { tz: string };

const REASONS: readonly [
  keyof typeof S.web.reasons & ('regular' | 'before' | 'beforeSome' | 'free'),
  (who: StandInPerson, row: StandInRow) => boolean,
][] = [
  ['regular', (who) => who.is_regular === true],
  ['before', (who, row) => who.taught_before === true && row.students.length === 1],
  ['beforeSome', (who) => who.taught_before === true],
  ['free', () => true],
];

/** Why this person: the first reason that holds; a name chosen by hand has none to give. */
export function reasonText(who: StandInPerson, row: StandInRow): string {
  if (who.gender === undefined) return S.web.reasons.byHand;
  const key = REASONS.find(([, holds]) => holds(who, row))?.[0] ?? 'free';
  return S.web.reasons[key][who.gender].replace('{student}', studentNames(row));
}

export const rowNames = (row: StandInRow, clock: ZonedClock): RowNames => ({
  student: studentNames(row),
  when: lessonWhenAt(new Date(row.lesson.starts_at), clock),
});
