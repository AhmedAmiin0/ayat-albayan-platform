import type { StateStorage } from 'zustand/middleware';
import { describe, expect, it } from 'vitest';
import { createScheduleView } from '../schedule-view.store';

const KEY = 'ab.schedule.admin';

const memory = (seed: Record<string, string> = {}) => {
  const data = new Map(Object.entries(seed));
  const storage: StateStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  return { data, storage };
};

describe('the schedule view, kept on this device', () => {
  it('starts on the detailed day with the week calendar', () => {
    const view = createScheduleView(memory().storage, KEY);
    const { period, dayStyle, weekStyle } = view.getState();
    expect([period, dayStyle, weekStyle]).toEqual(['day', 'detailed', 'calendar']);
  });

  it('saves every switch under its key and reads it back in a new store', async () => {
    const { data, storage } = memory();
    const view = createScheduleView(storage, KEY);
    view.getState().setPeriod('month');
    view.getState().setDayStyle('compact');
    view.getState().setWeekStyle('table');
    expect(JSON.parse(data.get(KEY) ?? '{}').state).toEqual({
      period: 'month',
      dayStyle: 'compact',
      weekStyle: 'table',
    });
    const again = createScheduleView(storage, KEY);
    await again.persist.rehydrate();
    expect(again.getState().period).toBe('month');
  });

  it('each screen keeps its own choice', () => {
    const { storage } = memory();
    createScheduleView(storage, KEY).getState().setPeriod('week');
    expect(createScheduleView(storage, 'ab.schedule.sales').getState().period).toBe('day');
  });

  it('a broken field falls back alone; a foreign value keeps the defaults', async () => {
    const bad = '{"state":{"period":"year","dayStyle":"compact"},"version":1}';
    const view = createScheduleView(memory({ [KEY]: bad }).storage, KEY);
    await view.persist.rehydrate();
    expect([view.getState().period, view.getState().dayStyle]).toEqual(['day', 'compact']);
    const foreign = createScheduleView(memory({ [KEY]: '{"state":7,"version":1}' }).storage, KEY);
    await foreign.persist.rehydrate();
    expect(foreign.getState().period).toBe('day');
  });

  it('a storage that throws keeps the choice for this run', () => {
    const broken: StateStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => undefined,
    };
    const view = createScheduleView(broken, KEY);
    view.getState().setPeriod('week');
    expect(view.getState().period).toBe('week');
  });
});
