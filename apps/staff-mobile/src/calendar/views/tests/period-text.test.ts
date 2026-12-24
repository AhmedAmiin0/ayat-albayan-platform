import { t } from '@ab/mobile-kit';
import { periodArrows, periodLabel, periodPills } from '@/calendar/views/period-text';

describe('periodLabel', () => {
  test('a day is its weekday and day/month, short enough for the date row', () => {
    expect(periodLabel('day', '2026-10-01')).toBe('الخميس 1\u200f/10');
  });

  test('a week is its Saturday to Friday as day/month', () => {
    expect(periodLabel('week', '2026-10-01')).toBe('26\u200f/9 – 2\u200f/10');
  });

  test('a month is its name and year', () => {
    expect(periodLabel('month', '2026-10-21')).toBe('أكتوبر 2026');
  });
});

test('each period names its arrows', () => {
  expect(periodArrows('day')).toEqual({ prev: t.calendar.prevDay, next: t.calendar.nextDay });
  expect(periodArrows('week')).toEqual({ prev: t.schedule.prevWeek, next: t.schedule.nextWeek });
  expect(periodArrows('month')).toEqual({
    prev: t.teacherSchedule.prevMonth,
    next: t.teacherSchedule.nextMonth,
  });
});

test('the period pills are day, week and month in that order', () => {
  expect(periodPills()).toEqual([
    { value: 'day', label: t.schedule.viewDay },
    { value: 'week', label: t.schedule.viewWeek },
    { value: 'month', label: t.schedule.viewMonth },
  ]);
});
