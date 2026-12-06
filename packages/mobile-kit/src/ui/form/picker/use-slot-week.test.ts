import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { renderHook } from '@testing-library/react-native';
import { slotWindow, useSlotWeek } from './use-slot-week';

// The family's request flow pages the same Riyadh weeks.
test('a Riyadh week: from its Saturday midnight, never before now', () => {
  const now = new Date('2026-11-16T10:00:00.000Z');
  expect(slotWindow('2026-11-21', now)).toEqual({
    from: '2026-11-20T21:00:00.000Z',
    to: '2026-11-27T21:00:00.000Z',
  });
  expect(slotWindow('2026-11-14', now)).toEqual({
    from: '2026-11-16T10:00:00.000Z',
    to: '2026-11-20T21:00:00.000Z',
  });
});

describe('the week and the window follow the server clock', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-11-20T20:00:00.000Z') }));
  afterEach(() => {
    learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
    jest.useRealTimers();
  });

  test('a device a day behind the server opens on the server week, from the server now', async () => {
    learnServerTime('Sat, 21 Nov 2026 20:00:00 GMT', deviceNowMs());
    const { result } = await renderHook(() => useSlotWeek('2026-11-01T10:00:00.000Z'));
    expect(result.current.thisWeek).toBe('2026-11-21');
    expect(result.current.from).toBe('2026-11-21T20:00:00.000Z');
  });
});
