import type { LessonView } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { CAIRO, OFF } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { entriesOf } from '@/features/teaching/schedule/grid/WeekAgenda/week-agenda.helpers';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { T_FATMA } from '@/features/teaching/schedule/overview-fixture';

const RIYADH = 'Asia/Riyadh';
const DAY = '2027-01-18';
const span = (starts_at: string, ends_at: string) => ({ starts_at, ends_at });

/** From 5:00 to 7:00 in Riyadh, before the hours a wide week shows. */
const EARLY = span('2027-01-18T02:00:00.000Z', '2027-01-18T04:00:00.000Z');
/** The whole 17 January in Cairo, which ends at 1:00 of the 18th in Riyadh. */
const SEVENTEENTH = span('2027-01-16T22:00:00.000Z', '2027-01-17T22:00:00.000Z');

const AT_SIX = lesson({ starts_at: '2027-01-18T03:00:00.000Z' });
/** 23:15 on the 17th in Cairo, 0:15 on the 18th in Riyadh. */
const LATE = lesson({ starts_at: '2027-01-17T21:15:00.000Z' });
const EVENING = lesson({ starts_at: '2027-01-18T16:00:00.000Z' });

/** The leaves beside the lessons of 18 January for a reader in Riyadh, null without an entry. */
function beside(off: typeof EARLY, lessons: LessonView[], withLeave = true) {
  const teacher = { ...T_FATMA, tz: CAIRO, time_off: [{ ...OFF, ...off }] };
  const row = { id: teacher.id, teacher, name: 'فاطمة', days: new Map([[DAY, lessons]]) };
  const [entry] = entriesOf([row], { day: DAY, tz: RIYADH, withLeave });
  return entry ? entry.away.map(({ daysOf }) => daysOf?.tz) : null;
}

describe('a leave outside the hours of the wide week (docs/81 §5.11)', () => {
  it('stands beside an open lesson early in the morning, with its hours', () => {
    expect(beside(EARLY, [EVENING, AT_SIX])).toEqual([CAIRO]);
  });

  it('stands beside a late lesson that falls on the next day for the reader', () => {
    expect(beside(SEVENTEENTH, [LATE])).toEqual([CAIRO]);
  });

  it('adds nothing beside a lesson it does not touch', () => {
    expect(beside(EARLY, [EVENING])).toEqual([]);
    expect(beside(EARLY, [lesson({ starts_at: EARLY.ends_at })])).toEqual([]);
    expect(beside(SEVENTEENTH, [EVENING])).toEqual([]);
  });

  it('adds no entry to a day without a lesson', () => {
    expect(beside(EARLY, [])).toBeNull();
    expect(beside(SEVENTEENTH, [])).toBeNull();
  });

  it('is left out while the part is off', () => {
    expect(beside(EARLY, [AT_SIX], false)).toEqual([]);
  });
});
