import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { NAV_WORDS, PERIOD_OPTIONS, periodTitle } from '@/features/teaching/schedule/period';

describe('period words', () => {
  it('names the three periods of the switch', () => {
    expect(PERIOD_OPTIONS.map((o) => o.label)).toEqual(['يوم', 'أسبوع', 'شهر']);
  });

  it('titles a day, a week and a month', () => {
    expect(periodTitle('day', '2026-10-05')).toBe('الاثنين 5 أكتوبر');
    expect(periodTitle('week', '2026-10-03')).toBe(t.schedule.weekOf.replace('{date}', '3 أكتوبر'));
    expect(periodTitle('month', '2026-10-31')).toBe('أكتوبر 2026');
  });

  it('gives each period its own previous, today and next words', () => {
    expect(NAV_WORDS.month).toEqual({
      prev: t.teacherSchedule.prevMonth,
      today: t.teacherSchedule.thisMonth,
      next: t.teacherSchedule.nextMonth,
    });
  });
});
