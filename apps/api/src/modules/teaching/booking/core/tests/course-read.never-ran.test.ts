import { describe, expect, it } from 'vitest';
import { bookedCourse, type CourseRuleRow } from '@/modules/teaching/booking/core/course-read';

// An 8-lesson Sun + Tue course booked from Sun 7 Feb 2027, moved to start Sun 20 Dec 2026 with a
// new teacher at 13:00: the old rules never ran and are stored ended on 7 Feb, after the new end.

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
  ends_on: '2027-02-07',
  status: 'ended',
  first_rule_id: null,
  sub: { package: '8', lessons_total: 8 },
  teacher: { tz: 'Africa/Cairo' },
  ...o,
});
const moved = { teacher_id: 't2', start_time_local: '13:00:00', status: 'active' as const };
const RULES = [
  rule({}),
  rule({ id: 'oldTue', byday: [2], start_time_local: '19:30:00', first_rule_id: 'oldSun' }),
  rule({ ...moved, id: 'newSun', starts_on: '2026-12-20', ends_on: '2027-01-12' }),
  rule({ ...moved, id: 'newTue', byday: [2], starts_on: '2026-12-20', ends_on: '2027-01-12' }),
];

describe('bookedCourse — rules that never ran do not decide the course', () => {
  it('the live rules give the end, the days and the teacher', () => {
    expect(bookedCourse(RULES, NOW)).toMatchObject({
      teacherId: 't2',
      startsOn: '2026-12-20',
      endsOn: '2027-01-12',
      days: [
        { weekday: 0, startTimeLocal: '13:00' },
        { weekday: 2, startTimeLocal: '13:00' },
      ],
    });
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

  it('an open-ended live rule beside ended capped ones still leaves a course', () => {
    const open = rule({ ...moved, id: 'open', starts_on: '2026-12-20', ends_on: null });
    expect(bookedCourse([rule({}), open], NOW)?.endsOn).toBe('2027-02-07');
  });
});
