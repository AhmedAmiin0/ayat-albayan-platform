import { afterEach, describe, expect, it, vi } from 'vitest';
import { webScheduleView } from '@/lib/schedule-view';

const NAME = 'ab.schedule.test';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('webScheduleView', () => {
  it('starts a browser that never chose on the screen landing and keeps it', () => {
    const store = webScheduleView(NAME, { period: 'week', weekStyle: 'table' });
    expect(store.getState()).toMatchObject({ period: 'week', weekStyle: 'table' });
    expect(JSON.parse(localStorage.getItem(NAME) ?? '{}').state).toMatchObject({ period: 'week' });
  });

  it('keeps the last choice over the landing on the next visit', () => {
    webScheduleView(NAME, { period: 'week' }).getState().setPeriod('month');
    expect(webScheduleView(NAME, { period: 'week' }).getState().period).toBe('month');
  });

  it('works for this visit only when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const store = webScheduleView(NAME);
    store.getState().setPeriod('month');
    expect(store.getState().period).toBe('month');
  });
});
