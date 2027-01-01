import type { SavedScheduleView } from '@ab/client-core';
import type { SchedulePeriod } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  parseScheduleSearch,
  type ScheduleSearch,
} from '@/features/teaching/schedule/filters/search';
import { dayPatch, periodPatch, resolveView } from '@/features/teaching/schedule/view';

const TODAY = '2026-12-24'; // a Thursday; its week starts on Saturday 19 December
const SAVED: SavedScheduleView = { period: 'week', dayStyle: 'detailed', weekStyle: 'calendar' };

const show = (search: ScheduleSearch) => resolveView(search, { saved: SAVED, today: TODAY });

/** One switch as the router applies it: the patch merged into the URL, then parsed again. */
function switchTo(search: ScheduleSearch, to: SchedulePeriod): ScheduleSearch {
  return parseScheduleSearch({ ...search, ...periodPatch(show(search), { to, today: TODAY }) });
}

describe('the picked day across periods (R-SCH-01)', () => {
  it('day Wed 30 Dec, then week, then day opens 30 Dec again', () => {
    const week = switchTo({ view: 'day', day: '2026-12-30' }, 'week');
    expect(show(week)).toMatchObject({ period: 'week', date: '2026-12-30' });
    expect(week.week).toBe('2026-12-26');
    expect(show(switchTo(week, 'day'))).toMatchObject({ period: 'day', date: '2026-12-30' });
  });

  it('day 17 Dec, then month, then day opens 17 Dec again', () => {
    const month = switchTo({ view: 'day', day: '2026-12-17' }, 'month');
    expect(show(month)).toMatchObject({ period: 'month', date: '2026-12-17' });
    expect(show(switchTo(month, 'day'))).toMatchObject({ period: 'day', date: '2026-12-17' });
  });

  it('keeps a picked day of the current week, and today stays out of the URL', () => {
    const week = switchTo({ view: 'day', day: '2026-12-22' }, 'week');
    expect(show(switchTo(week, 'day')).date).toBe('2026-12-22');
    expect(switchTo({}, 'day')).toEqual({ view: 'day' });
    expect(switchTo({ view: 'day' }, 'week')).toEqual({});
  });

  it('a day opened from the month is the day kept when the month comes back', () => {
    const month = parseScheduleSearch({ month: '2027-01' });
    const day = parseScheduleSearch({
      ...month,
      ...dayPatch(show(month), { date: '2027-01-13', today: TODAY }),
    });
    expect(show(switchTo(day, 'month'))).toMatchObject({ period: 'month', date: '2027-01-13' });
  });

  it('ignores a picked day outside the shown week or month', () => {
    expect(show({ week: '2026-12-26', day: '2026-12-17' }).date).toBe('2026-12-26');
    expect(show({ month: '2027-01', day: '2026-12-17' }).date).toBe('2027-01-01');
    expect(show({ week: '2026-12-19' }).date).toBe(TODAY);
  });
});
