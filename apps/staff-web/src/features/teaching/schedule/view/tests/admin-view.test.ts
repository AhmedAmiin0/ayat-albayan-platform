import { describe, expect, it } from 'vitest';
import type { SavedScheduleView } from '@ab/client-core';
import {
  todayPatch,
  dayPatch,
  dayStylePatch,
  periodPatch,
  resolveView,
  stepPatch,
} from '@/features/teaching/schedule/view';

const TODAY = '2026-10-06'; // a Tuesday
const SAVED: SavedScheduleView = { period: 'week', dayStyle: 'compact', weekStyle: 'calendar' };
const at = (search: Parameters<typeof resolveView>[0]) =>
  resolveView(search, { saved: SAVED, today: TODAY });

describe('resolveView', () => {
  it('follows the browser choice when the URL names nothing', () => {
    expect(at({})).toEqual({ ...SAVED, date: TODAY });
  });

  it('reads the period and its anchor from the URL, old links included', () => {
    expect(at({ view: 'day', day: '2026-10-09' })).toMatchObject({
      period: 'day',
      dayStyle: 'detailed',
      date: '2026-10-09',
    });
    expect(at({ week: '2026-10-10', layout: 'table' })).toMatchObject({
      period: 'week',
      weekStyle: 'table',
      date: '2026-10-10',
    });
    expect(at({ month: '2026-12' })).toMatchObject({ period: 'month', date: '2026-12-01' });
    expect(at({ period: 'day' })).toMatchObject({
      period: 'day',
      dayStyle: 'compact',
      date: TODAY,
    });
  });
});

describe('navigation patches', () => {
  const day = at({ view: 'compact', day: '2026-10-09' });
  const week = at({});

  it('steps a period and leaves the current one out of the URL', () => {
    expect(stepPatch(day, { by: 1, today: TODAY })).toMatchObject({
      view: 'compact',
      day: '2026-10-10',
    });
    expect(stepPatch(week, { by: 1, today: TODAY })).toMatchObject({ week: '2026-10-10' });
    expect(stepPatch(week, { by: -1, today: TODAY }).week).toBe('2026-09-26');
    expect(todayPatch(at({ week: '2026-10-17' }), TODAY).week).toBeUndefined();
    const month = at({ month: '2026-11' });
    expect(stepPatch(month, { by: -1, today: TODAY })).toMatchObject({ month: undefined });
    expect(stepPatch(month, { by: 1, today: TODAY })).toMatchObject({ month: '2026-12' });
  });

  it('switching the period keeps the picked date; today stays out of the URL', () => {
    expect(periodPatch(day, { to: 'week', today: TODAY })).toMatchObject({
      week: '2026-10-03',
      day: '2026-10-09',
    });
    expect(periodPatch(day, { to: 'month', today: TODAY })).toMatchObject({
      month: '2026-10',
      day: '2026-10-09',
    });
    const later = at({ week: '2026-10-17' });
    expect(periodPatch(later, { to: 'day', today: TODAY })).toMatchObject({
      view: 'compact',
      day: '2026-10-17',
    });
    expect(periodPatch(week, { to: 'day', today: TODAY })).toMatchObject({ day: undefined });
    expect(periodPatch(day, { to: 'week', today: TODAY })).toMatchObject({
      view: undefined,
      tab: undefined,
    });
  });

  it('the day style is the view key and drops the compact tab', () => {
    expect(dayStylePatch('detailed')).toEqual({ view: 'day', tab: undefined });
    expect(dayStylePatch('compact')).toEqual({ view: 'compact', tab: undefined });
  });

  it('a day head opens that very day in the day style the browser keeps', () => {
    expect(dayPatch(week, { date: '2026-10-08', today: TODAY })).toMatchObject({
      view: 'compact',
      day: '2026-10-08',
      week: undefined,
    });
    expect(dayPatch(week, { date: TODAY, today: TODAY })).toMatchObject({ day: undefined });
  });
});
