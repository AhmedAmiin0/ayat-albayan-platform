import { describe, expect, it } from 'vitest';
import { plannedCourseEnd } from '@/modules/teaching/booking/core/booking.course-end';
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
