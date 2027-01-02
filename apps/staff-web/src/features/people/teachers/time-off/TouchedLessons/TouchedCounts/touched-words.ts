import { counted } from '@ab/core';
import { joinNames, lessonWhenAt, type TouchedLessons } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { locale, t, tzCity } from '@ab/web-kit';

const W = t.hr.standIn.web.touched;
const SHOWN = 5;

const countLine = (forms: Parameters<typeof counted>[0], n: number): string[] =>
  n === 0 ? [] : [counted(forms, n)];

/** The three numbers, each only when there is one; empty when the days hold no lesson at all. */
export const touchedCounts = ({ lessons, later, stand_ins }: TouchedLessons): string[] => [
  ...countLine(W.booked, lessons.length),
  ...countLine(W.later, later),
  ...countLine(W.standIns, stand_ins),
];

export const touchedRows = ({ lessons }: TouchedLessons, clock: ClockOptions) =>
  lessons.slice(0, SHOWN).map((lesson) => ({
    id: lesson.id,
    when: lessonWhenAt(new Date(lesson.starts_at), clock),
    who: joinNames(
      lesson.students.map((s) => s.name),
      locale,
    ),
  }));

/** Whose hours these are (docs/07 §1.7). */
export const touchedZone = (teacherTz: string | undefined, viewerTz: string): string => {
  const tz = teacherTz ?? viewerTz;
  return (teacherTz ? W.zone : t.schedule.zoneNote).replace('{city}', tzCity(tz) ?? tz);
};

export const touchedMore = ({ lessons }: TouchedLessons): string | null =>
  lessons.length > SHOWN ? counted(W.more, lessons.length - SHOWN) : null;
