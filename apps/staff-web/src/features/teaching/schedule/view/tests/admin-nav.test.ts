import { createScheduleView } from '@ab/client-core';
import { describe, expect, it, vi } from 'vitest';
import { adminNav, resolveView } from '@/features/teaching/schedule/view';

const TODAY = '2026-10-06';
const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

function nav(search: Parameters<typeof resolveView>[0]) {
  const store = createScheduleView(memory(), 'ab.schedule.test');
  const view = resolveView(search, { saved: store.getState(), today: TODAY });
  const patch = vi.fn();
  return { store, patch, on: adminNav({ view, today: TODAY, store, patch }) };
}

describe('adminNav', () => {
  it('keeps what is on screen when the period changes', () => {
    const { store, patch, on } = nav({ week: '2026-10-17', layout: 'table' });
    on.onPeriod('month');
    expect(store.getState()).toMatchObject({ period: 'month', weekStyle: 'table' });
    expect(patch).toHaveBeenCalledWith(
      expect.objectContaining({ month: '2026-10', day: '2026-10-17', layout: undefined }),
    );
  });

  it('keeps the styles and opens a day from its head', () => {
    const { store, patch, on } = nav({ week: '2026-10-17' });
    on.onWeekStyle('calendar');
    expect(store.getState().weekStyle).toBe('calendar');
    expect(patch).toHaveBeenLastCalledWith({ layout: 'calendar' });
    on.onDayStyle('compact');
    expect(patch).toHaveBeenLastCalledWith({ view: 'compact', tab: undefined });
    on.onDay('2026-10-19');
    expect(store.getState().period).toBe('day');
    expect(patch).toHaveBeenLastCalledWith(expect.objectContaining({ day: '2026-10-19' }));
  });

  it('steps and goes back to today, keeping the shown period', () => {
    const { store, patch, on } = nav({ month: '2026-12' });
    on.onStep(1);
    expect(patch).toHaveBeenLastCalledWith(expect.objectContaining({ month: '2027-01' }));
    on.onToday();
    expect(patch).toHaveBeenLastCalledWith(expect.objectContaining({ month: undefined }));
    expect(store.getState().period).toBe('month');
  });

  it('stays on the linked period when a step or today lands on the current one', () => {
    const { store, patch, on } = nav({ week: '2026-10-10' });
    on.onStep(-1);
    const back = patch.mock.lastCall?.[0];
    expect(resolveView(back, { saved: store.getState(), today: TODAY }).period).toBe('week');
    const month = nav({ month: '2026-12' });
    month.on.onToday();
    const now = month.patch.mock.lastCall?.[0];
    expect(resolveView(now, { saved: month.store.getState(), today: TODAY }).period).toBe('month');
  });
});
