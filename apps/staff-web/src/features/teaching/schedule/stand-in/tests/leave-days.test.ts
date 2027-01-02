import { describe, expect, it } from 'vitest';
import {
  CAIRO,
  HOURS,
  RIYADH_DAYS,
} from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { leaveDaysText } from '@/features/teaching/schedule/stand-in/leave-days';

/** The office reads in Riyadh. */
const CLOCK = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const days = (span: { starts_at: string; ends_at: string }, tz?: string) =>
  leaveDaysText({ ...span, tz }, CLOCK);

describe('the days of a leave', () => {
  it('are the teacher’s own days, counted', () => {
    const cairo = { starts_at: '2027-01-16T22:00:00.000Z', ends_at: '2027-01-19T22:00:00.000Z' };
    expect(days(cairo, CAIRO)).toMatch(/17.*19 يناير · 3 أيام$/);
  });

  it('one day is not counted', () => {
    const one = { starts_at: '2027-01-16T22:00:00.000Z', ends_at: '2027-01-17T22:00:00.000Z' };
    expect(days(one, CAIRO)).toMatch(/17 يناير$/);
  });

  it('made from an office in another zone they are the days that office typed', () => {
    const text = days(RIYADH_DAYS, CAIRO);
    expect(text).toMatch(/17.*19 يناير · 3 أيام$/);
    expect(text).not.toMatch(/16|:00/);
  });

  it('up to and over a day without a midnight they are counted too', () => {
    const start = '2027-04-24T22:00:00.000Z';
    const toThursday = { starts_at: start, ends_at: '2027-04-29T22:00:00.000Z' };
    expect(days(toThursday, CAIRO)).toMatch(/25.*29 أبريل · 5 أيام$/);
    const toFriday = { starts_at: start, ends_at: '2027-04-30T22:00:00.000Z' };
    expect(days(toFriday, CAIRO)).toMatch(/25.*30 أبريل · 6 أيام$/);
  });
});

describe('a leave with hours', () => {
  it('reads in the zone of the reader, like the lessons beside it, and is not counted', () => {
    const text = days(HOURS, CAIRO);
    expect(text).toMatch(/24 يناير.*10:00 ص – .*24 يناير.*2:00 م$/);
    expect(text).not.toMatch(/9:00|1:00/);
  });

  it('over several days it is not counted in days either', () => {
    const text = days({ ...HOURS, ends_at: '2027-01-26T11:00:00.000Z' }, CAIRO);
    expect(text).toMatch(/2:00 م$/);
  });
});
