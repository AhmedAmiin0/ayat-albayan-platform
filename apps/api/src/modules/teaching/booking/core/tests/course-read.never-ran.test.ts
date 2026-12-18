import { describe, expect, it } from 'vitest';
import { bookedCourse, type CourseRuleRow } from '@/modules/teaching/booking/core/course-read';

// An 8-lesson Sun + Tue course booked from Sun 7 Feb 2027, moved to start Sun 20 Dec 2026 with a
// new teacher at 13:00: the old rules never ran and end the day before they start (6 Feb).

const NOW = new Date('2026-12-17T09:00:00Z');
const rule = (o: Partial<CourseRuleRow>): CourseRuleRow => ({
  id: 'oldSun',
  subscription_id: 'sub1',
  teacher_id: 't1',
  duration_min: 45,
  start_time_local: '17:00:00',
  tz: 'Asia/Riyadh',
  byday: [0],
  starts_on: '2027-02-07',
  ends_on: '2027-02-06',
  status: 'ended',
  first_rule_id: null,
  sub: { package: '8', lessons_total: 8 },
  teacher: { tz: 'Africa/Cairo' },
  ...o,
});
const moved = { teacher_id: 't2', start_time_local: '13:00:00', status: 'active' as const };
const span = { starts_on: '2026-12-20', ends_on: '2027-01-12' };
const newRules = (o: Partial<CourseRuleRow> = {}) => [
  rule({ ...moved, ...span, id: 'newSun', ...o }),
  rule({ ...moved, ...span, id: 'newTue', byday: [2], ...o }),
];
const OLD = [
  rule({}),
  rule({ id: 'oldTue', byday: [2], start_time_local: '19:30:00', first_rule_id: 'oldSun' }),
];
const MOVED = {
  teacherId: 't2',
  startsOn: '2026-12-20',
  endsOn: '2027-01-12',
  days: [
    { weekday: 0, startTimeLocal: '13:00' },
    { weekday: 2, startTimeLocal: '13:00' },
  ],
};

describe('bookedCourse — rules that never ran hold no day and never decide the course', () => {
  it('the new rules give the end, the days and the teacher', () => {
    expect(bookedCourse([...OLD, ...newRules()], NOW)).toMatchObject(MOVED);
  });

  it('still so once the daily job ends the new rules: status does not decide', () => {
    const ended = newRules({ status: 'ended' });
    expect(bookedCourse([...OLD, ...ended], NOW)).toMatchObject(MOVED);
  });

  it('a stop on Tue 29 Dec ends the new rules that day: the course ends then', () => {
    const stopped = newRules({ status: 'ended', ends_on: '2026-12-29' });
    const at = new Date('2026-12-29T09:00:00Z');
    expect(bookedCourse([...OLD, ...stopped], at)).toMatchObject({ ...MOVED, endsOn: '2026-12-29' });
  });

  it('a finished or stopped course (every rule ended) reads its latest rules', () => {
    const done = [
      rule({ starts_on: '2026-10-04', ends_on: '2026-11-01' }),
      rule({ id: 'r2', byday: [2], starts_on: '2026-11-02', ends_on: '2026-11-30' }),
    ];
    expect(bookedCourse(done, NOW)).toMatchObject({
      endsOn: '2026-11-30',
      days: [{ weekday: 2, startTimeLocal: '17:00' }],
    });
  });

  it('an old rule ended on its own first day (before the fix, no backfill) still holds it', () => {
    const open = rule({ ...moved, id: 'open', starts_on: '2026-12-20', ends_on: null });
    const legacy = rule({ ends_on: '2027-02-07' });
    expect(bookedCourse([legacy, open], NOW)?.endsOn).toBe('2027-02-07');
  });

  it('no capped rule holding a day (only never-ran or open-ended rules): no course', () => {
    const open = rule({ ...moved, id: 'open', starts_on: '2026-12-20', ends_on: null });
    expect(bookedCourse([...OLD, open], NOW)).toBeNull();
    expect(bookedCourse(OLD, NOW)).toBeNull();
  });
});
