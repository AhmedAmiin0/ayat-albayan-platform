import { describe, expect, it } from 'vitest';
import { NAV_BY_VIEW } from '@/features/teaching/schedule/ScheduleNav/nav-view';

const dates = {
  today: '2026-12-02',
  thisWeek: '2026-11-28',
  day: '2026-12-02',
  week: '2026-11-28',
};

describe('NAV_BY_VIEW', () => {
  it('day: steps one day and keeps today out of the URL', () => {
    expect(NAV_BY_VIEW.day.step(dates, 1)).toEqual({ day: '2026-12-03' });
    expect(NAV_BY_VIEW.day.step({ ...dates, day: '2026-12-01' }, 1)).toEqual({ day: undefined });
    expect(NAV_BY_VIEW.day.atToday(dates)).toBe(true);
    expect(NAV_BY_VIEW.day.atToday({ ...dates, day: '2026-12-01' })).toBe(false);
  });

  it('week: steps seven days and keeps this week out of the URL', () => {
    expect(NAV_BY_VIEW.week.step(dates, -1)).toEqual({ week: '2026-11-21' });
    expect(NAV_BY_VIEW.week.step({ ...dates, week: '2026-11-21' }, 1)).toEqual({ week: undefined });
    expect(NAV_BY_VIEW.week.atToday({ ...dates, week: '2026-11-21' })).toBe(false);
  });

  it('opening the day view starts on today in this week, else on the shown Saturday', () => {
    expect(NAV_BY_VIEW.day.open(dates)).toEqual({ view: 'day', day: undefined, week: undefined });
    expect(NAV_BY_VIEW.day.open({ ...dates, week: '2026-11-21' })).toMatchObject({
      day: '2026-11-21',
    });
  });

  it('opening the week view shows the week of the day shown', () => {
    expect(NAV_BY_VIEW.week.open({ ...dates, day: '2026-11-25' })).toEqual({
      view: undefined,
      day: undefined,
      week: '2026-11-21',
    });
    expect(NAV_BY_VIEW.week.open(dates).week).toBeUndefined();
  });
});
