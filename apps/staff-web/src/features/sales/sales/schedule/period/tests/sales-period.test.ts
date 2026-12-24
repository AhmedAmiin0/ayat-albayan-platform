import { createScheduleView } from '@ab/client-core';
import { describe, expect, it, vi } from 'vitest';
import { salesNav, salesToday } from '@/features/sales/sales/schedule/period';

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

function nav(period: 'day' | 'week' | 'month', date: string) {
  const store = createScheduleView(memory(), 'ab.schedule.sales.test');
  const patch = vi.fn();
  return { store, patch, on: salesNav({ period, date, today: '2026-10-06', store, patch }) };
}

describe('salesToday', () => {
  it('counts the day in Riyadh and the week and month in the viewer zone', () => {
    const now = new Date('2026-12-06T21:30:00.000Z'); // 00:30 Riyadh, 23:30 Cairo
    expect(salesToday('day', { now, tz: 'Africa/Cairo' })).toBe('2026-12-07');
    expect(salesToday('week', { now, tz: 'Africa/Cairo' })).toBe('2026-12-06');
  });
});

describe('salesNav', () => {
  it('steps the period and leaves the current one out of the URL', () => {
    const { patch, on } = nav('month', '2026-11-10');
    on.onStep(1);
    expect(patch).toHaveBeenLastCalledWith({ date: '2026-12-10' });
    on.onStep(-1);
    expect(patch).toHaveBeenLastCalledWith({ date: undefined });
    on.onToday();
    expect(patch).toHaveBeenLastCalledWith({ date: undefined });
  });

  it('keeps the date across periods and remembers the period', () => {
    const { store, patch, on } = nav('day', '2026-10-20');
    on.onPeriod('week');
    expect(store.getState().period).toBe('week');
    expect(patch).toHaveBeenLastCalledWith({
      period: undefined,
      tab: undefined,
      date: '2026-10-20',
    });
  });

  it('opens a day from the week', () => {
    const { store, patch, on } = nav('week', '2026-10-06');
    on.onDay('2026-10-08');
    expect(store.getState().period).toBe('day');
    expect(patch).toHaveBeenLastCalledWith({
      period: undefined,
      tab: undefined,
      date: '2026-10-08',
    });
  });
});
