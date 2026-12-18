import { describe, expect, it } from 'vitest';
import { courseEndsOn, timeGroups, type TimeGroup } from '../../day-times';
import { courseDates, partOfDay } from '..';

const SUN = 0;
const TUE = 2;
const THU = 4;
const SAT = 6;
const RIYADH = 'Asia/Riyadh';
const group = (startTimeLocal: string, byday: number[]): TimeGroup => ({ startTimeLocal, byday });

describe('courseDates: the N lessons of the picked days from the first lesson', () => {
  it('two days with their own times, in date order (Riyadh)', () => {
    const groups = [group('17:00', [SUN]), group('19:30', [TUE])];
    const dates = courseDates({ groups, startsOn: '2026-10-18', lessonsTotal: 3, tz: RIYADH });
    expect(dates).toStrictEqual([
      { date: '2026-10-18', weekday: SUN, time: '17:00', startsAt: '2026-10-18T14:00:00.000Z' },
      { date: '2026-10-20', weekday: TUE, time: '19:30', startsAt: '2026-10-20T16:30:00.000Z' },
      { date: '2026-10-25', weekday: SUN, time: '17:00', startsAt: '2026-10-25T14:00:00.000Z' },
    ]);
  });

  it('two times on one day: earlier first, the count stops mid-week', () => {
    const groups = [group('17:00', [SUN]), group('09:00', [SUN])];
    const dates = courseDates({ groups, startsOn: '2026-12-20', lessonsTotal: 3, tz: RIYADH });
    expect(dates.map((d) => `${d.date} ${d.time}`)).toStrictEqual([
      '2026-12-20 09:00',
      '2026-12-20 17:00',
      '2026-12-27 09:00',
    ]);
  });

  it('starts on the first picked weekday on or after startsOn', () => {
    const dates = courseDates({
      groups: [group('17:00', [SUN])],
      startsOn: '2026-12-21',
      lessonsTotal: 2,
      tz: 'Africa/Cairo',
    });
    expect(dates.map((d) => d.date)).toStrictEqual(['2026-12-27', '2027-01-03']);
  });

  it.each([
    { tz: RIYADH, time: '17:00', startsAt: '2026-12-20T14:00:00.000Z', part: 'evening' },
    { tz: 'Africa/Cairo', time: '17:00', startsAt: '2026-12-20T15:00:00.000Z', part: 'evening' },
    { tz: 'Africa/Cairo', time: '23:30', startsAt: '2026-12-20T21:30:00.000Z', part: 'night' },
    { tz: RIYADH, time: '01:30', startsAt: '2026-12-19T22:30:00.000Z', part: 'night' },
    { tz: 'Asia/Kathmandu', time: '17:00', startsAt: '2026-12-20T11:15:00.000Z', part: 'evening' },
    { tz: 'Asia/Kathmandu', time: '05:00', startsAt: '2026-12-19T23:15:00.000Z', part: 'morning' },
  ])('$tz $time: weekday and part of day in the course zone', ({ tz, time, startsAt, part }) => {
    const [lesson] = courseDates({
      groups: [group(time, [SUN])],
      startsOn: '2026-12-20',
      lessonsTotal: 1,
      tz,
    });
    expect(lesson).toStrictEqual({ date: '2026-12-20', weekday: SUN, time, startsAt });
    expect(partOfDay(time)).toBe(part);
  });

  it('keeps the wall clock across a DST change (Europe/London, 25 Oct 2026)', () => {
    const dates = courseDates({
      groups: [group('17:00', [SAT])],
      startsOn: '2026-10-24',
      lessonsTotal: 2,
      tz: 'Europe/London',
    });
    expect(dates.map((d) => [d.time, d.startsAt])).toStrictEqual([
      ['17:00', '2026-10-24T16:00:00.000Z'],
      ['17:00', '2026-10-31T17:00:00.000Z'],
    ]);
  });

  it.each([
    [[group('17:00', [SUN]), group('19:30', [TUE])], '2026-10-18', 8],
    [[group('16:00', [SAT, THU])], '2026-12-17', 12],
    [[group('09:00', [SUN]), group('21:00', [SUN, TUE])], '2026-12-21', 7],
    [[group('17:00', [SUN, TUE, THU])], '2026-12-20', 1],
  ])('ends on courseEndsOn for the same input (%#)', (groups, startsOn, lessonsTotal) => {
    const dates = courseDates({ groups, startsOn, lessonsTotal, tz: RIYADH });
    expect(dates).toHaveLength(lessonsTotal);
    expect(dates.at(-1)?.date).toBe(courseEndsOn({ groups, startsOn, lessonsTotal }));
  });

  it('matches courseEndsOn on a timeGroups booking with a day of its own time', () => {
    const groups = timeGroups({
      byday: [SUN, TUE],
      startTimeLocal: '17:00',
      dayTimes: [{ weekday: TUE, startTimeLocal: '19:30' }],
    });
    const dates = courseDates({ groups, startsOn: '2026-10-18', lessonsTotal: 8, tz: RIYADH });
    expect(dates.at(-1)?.date).toBe('2026-11-10');
    const weeks = Array.from({ length: 4 }, () => ['17:00', '19:30']).flat();
    expect(dates.map((d) => d.time)).toStrictEqual(weeks);
  });

  it.each([
    ['no day picked', [], 8],
    ['a group without days', [group('17:00', [])], 8],
    ['no lessons', [group('17:00', [SUN])], 0],
    ['a negative count', [group('17:00', [SUN])], -1],
  ])('is empty for %s', (_label, groups, lessonsTotal) => {
    const dates = courseDates({ groups, startsOn: '2026-12-20', lessonsTotal, tz: RIYADH });
    expect(dates).toStrictEqual([]);
  });
});
