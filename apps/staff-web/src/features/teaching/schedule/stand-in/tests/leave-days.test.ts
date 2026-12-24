import { describe, expect, it } from 'vitest';
import { leaveDaysText } from '@/features/teaching/schedule/stand-in/leave-days';

const CLOCK = { cycle: '12', locale: 'ar' } as const;
const days = (starts_at: string, ends_at: string, tz?: string) =>
  leaveDaysText({ starts_at, ends_at, tz }, CLOCK);

describe('the days of a leave', () => {
  it('are the teacher’s own days, counted', () => {
    const text = days('2027-01-16T22:00:00.000Z', '2027-01-19T22:00:00.000Z', 'Africa/Cairo');
    expect(text).toMatch(/17.*19 يناير · 3 أيام$/);
  });

  it('one day is not counted', () => {
    const text = days('2027-01-16T22:00:00.000Z', '2027-01-17T22:00:00.000Z', 'Africa/Cairo');
    expect(text).toMatch(/17 يناير$/);
  });
});
