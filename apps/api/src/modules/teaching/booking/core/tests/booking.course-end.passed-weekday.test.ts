import { describe, expect, it } from 'vitest';
import {
  plannedCourseEnd,
  plannedCourseFirstDay,
} from '@/modules/teaching/booking/core/booking.course-end';
import { planSeries, type SeriesRule } from '@/modules/teaching/booking/plan/booking.series-plan';

// Sun 29 Nov 2026, 18:30 in Muscat: the opening Sunday's 16:30 has passed.
const now = new Date('2026-11-29T14:30:00Z');
const rule: SeriesRule = {
  byday: [0, 2],
  startTimeLocal: '16:30',
  dayTimes: [],
  tz: 'Asia/Muscat',
  durationMin: 45,
  startsOn: '2026-11-29',
  single: false,
};
const starts = (rules: ReturnType<typeof planSeries>) =>
  rules.flatMap((p) => p.occurrences.map((o) => o.starts_at.toISOString())).sort();

describe('a weekday whose first-week date already passed (Sunday + Tuesday at 16:30)', () => {
  it('the 8-lesson course starts on Tue 1 Dec, then Sun 6 Dec, and ends on Sun 27 Dec', () => {
    const endsOn = plannedCourseEnd({ rule, now, lessonsTotal: 8 });
    expect(endsOn).toBe('2026-12-27');
    const plans = planSeries({ rule, now, horizonWeeks: 5, endsOn });
    const all = starts(plans);
    expect(all).toHaveLength(8);
    expect(all.slice(0, 3)).toEqual([
      '2026-12-01T12:30:00.000Z',
      '2026-12-06T12:30:00.000Z',
      '2026-12-08T12:30:00.000Z',
    ]);
    expect(all.at(-1)).toBe('2026-12-27T12:30:00.000Z');
  });
});

describe('plannedCourseFirstDay: the first lesson’s day in the course zone (docs/75 call 1)', () => {
  it('a passed opening weekday: the next picked day, not startsOn', () => {
    expect(plannedCourseFirstDay({ rule, now })).toBe('2026-12-01');
  });

  it('startsOn on a day not picked: the first picked weekday after it', () => {
    const sunday = { ...rule, byday: [0], startsOn: '2026-12-03' };
    expect(plannedCourseFirstDay({ rule: sunday, now })).toBe('2026-12-06');
  });

  it('05:00 in Kathmandu (+5:45) is the day before in UTC: the course zone’s day counts', () => {
    const early = { ...rule, tz: 'Asia/Kathmandu', startTimeLocal: '05:00', byday: [3] };
    expect(plannedCourseFirstDay({ rule: { ...early, startsOn: '2026-12-02' }, now })).toBe('2026-12-02');
  });

  it('no picked day: null', () => {
    expect(plannedCourseFirstDay({ rule: { ...rule, byday: [] }, now })).toBeNull();
  });
});
