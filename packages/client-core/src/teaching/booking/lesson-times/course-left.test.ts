import type { BookedCourse } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { changeLessonsLeft } from './course-left';

// Sun 17:00 and Wed 19:30 in Riyadh (UTC+3): 8 lessons from Sun 6 Sep to Wed 30 Sep 2026.
type Left = Parameters<typeof changeLessonsLeft>[0];
const course: Left = {
  tz: 'Asia/Riyadh',
  startsOn: '2026-09-06',
  endsOn: '2026-09-30',
  opensOn: '2026-09-17',
  days: [
    { weekday: 0, startTimeLocal: '17:00' },
    { weekday: 3, startTimeLocal: '19:30' },
  ],
  lessonsTotal: 8,
} satisfies Pick<BookedCourse, keyof Left>;
const THU_17 = '2026-09-17T00:00:00.000Z';
/** A pick at noon UTC: 15:00 in Riyadh, the same local day. */
const on = (date: string): string => `${date}T12:00:00.000Z`;

describe('changeLessonsLeft: the lessons a change books, as the server counts them', () => {
  it('a change before any lesson books the whole course', () => {
    const ahead = { ...course, opensOn: course.startsOn };
    expect(
      changeLessonsLeft(ahead, { picks: [on('2026-09-06')], now: '2026-09-01T00:00:00.000Z' }),
    ).toBe(8);
  });

  it('mid-course: only the lessons from the change on, not the full count', () => {
    expect(changeLessonsLeft(course, { picks: [on('2026-09-17')], now: THU_17 })).toBe(4);
  });

  it('a lesson of the start day that already began stays counted', () => {
    const now = '2026-09-20T14:30:00.000Z';
    const today = { ...course, opensOn: '2026-09-20' };
    expect(changeLessonsLeft(today, { picks: [on('2026-09-20')], now })).toBe(3);
    expect(
      changeLessonsLeft(today, { picks: [on('2026-09-20')], now: '2026-09-20T13:00:00.000Z' }),
    ).toBe(4);
  });

  it('a later start keeps the old days before it', () => {
    expect(changeLessonsLeft(course, { picks: [on('2026-09-24')], now: THU_17 })).toBe(2);
  });

  it('a start before a course booked ahead counts from its own first day', () => {
    const ahead = { ...course, opensOn: course.startsOn };
    expect(
      changeLessonsLeft(ahead, { picks: [on('2026-09-01')], now: '2026-08-30T00:00:00.000Z' }),
    ).toBe(8);
  });

  it('old rules of a pending change hold days it cannot see: the full count', () => {
    const pending = { ...course, startsOn: '2026-09-20', opensOn: '2026-09-17' };
    expect(changeLessonsLeft(pending, { picks: [on('2026-09-17')], now: THU_17 })).toBe(8);
  });

  it('past the course end: one lesson, the server answers course_finished', () => {
    expect(
      changeLessonsLeft(course, { picks: [on('2026-10-04')], now: '2026-10-02T00:00:00.000Z' }),
    ).toBe(1);
  });

  it('the earliest pick starts the change; none picked yet starts it today', () => {
    const picks = [on('2026-09-27'), on('2026-09-24')];
    expect(changeLessonsLeft(course, { picks, now: THU_17 })).toBe(2);
    expect(changeLessonsLeft(course, { picks: [], now: THU_17 })).toBe(4);
  });

  it('a course without days keeps its count', () => {
    expect(
      changeLessonsLeft({ ...course, days: [] }, { picks: [on('2026-09-17')], now: THU_17 }),
    ).toBe(8);
  });

  it('an open-ended course is capped at its count', () => {
    const open = { ...course, endsOn: '9999-12-31' };
    expect(changeLessonsLeft(open, { picks: [on('2026-09-17')], now: THU_17 })).toBe(8);
  });
});
