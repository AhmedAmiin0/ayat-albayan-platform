import { apiErrorCode } from '@ab/client-core';
import { lessonWhenAt, type CoverRow } from '@ab/shared';
import { weekdayDayMonth } from '@ab/time';
import { locale, t, viewerZone, type Clock } from '@ab/web-kit';
import { conflictsOf, lessonErrorText } from '@/features/teaching/schedule/api';
import { studentNames } from '@/features/teaching/schedule/lesson/lessons';
import { conflictText } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import type { RowNames, StandInPerson } from './decisions.types';

const S = t.hr.standIn;
type ZonedClock = Clock & { tz: string };

const REASONS: readonly [
  keyof typeof S.web.reasons & ('regular' | 'before' | 'beforeSome' | 'free'),
  (who: StandInPerson, row: CoverRow) => boolean,
][] = [
  ['regular', (who) => who.is_regular === true],
  ['before', (who, row) => who.taught_before === true && row.students.length === 1],
  ['beforeSome', (who) => who.taught_before === true],
  ['free', () => true],
];

/** Why this person: the first reason that holds; a name chosen by hand has none to give. */
export function reasonText(who: StandInPerson, row: CoverRow): string {
  if (who.gender === undefined) return S.web.reasons.byHand;
  const key = REASONS.find(([, holds]) => holds(who, row))?.[0] ?? 'free';
  return S.web.reasons[key][who.gender].replace('{student}', studentNames(row));
}

export const rowNames = (row: CoverRow, clock: ZonedClock): RowNames => ({
  student: studentNames(row),
  when: lessonWhenAt(new Date(row.lesson.starts_at), clock),
});

/** The family's message for a stand-in, the day in the family's own zone (docs/81 §5.7). */
export function familyReadsText(row: CoverRow, teacher: string): string {
  const tz = row.lesson.students[0]?.tz ?? viewerZone();
  const day = weekdayDayMonth(new Date(row.lesson.starts_at), { tz, locale });
  return S.notice.family.body
    .replace('{student}', studentNames(row))
    .replace('{day}', day)
    .replace('{teacher}', teacher);
}

/** The lesson drawer names some of these codes in its own words; here a stand-in was refused. */
const REFUSED: Readonly<Record<string, string>> = S.errors;

/** Why one decision was refused; the first clash is enough to choose again. */
export function decisionErrorText(error: unknown, clock: ZonedClock): string {
  const clash = conflictsOf(error)?.[0];
  if (clash) return conflictText(clash, clock);
  return REFUSED[apiErrorCode(error) ?? ''] ?? lessonErrorText(error);
}
