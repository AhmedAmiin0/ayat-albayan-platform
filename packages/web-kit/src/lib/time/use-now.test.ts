import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { deviceNowMs, learnServerTime, serverClock } from '@ab/client-core';
import { useNow } from './use-now';

const show = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-10-26T20:59:00Z'),
    toFake: ['Date', 'setInterval', 'clearInterval'],
  });
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('ticks every interval', () => {
  const { result } = renderHook(() => useNow());
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(result.current.toISOString()).toBe('2026-10-26T21:00:00.000Z');
});

test('a tab shown again reads the clock at once; a hidden one does not', () => {
  const { result } = renderHook(() => useNow());
  vi.setSystemTime(new Date('2026-10-27T05:00:00Z'));
  show('hidden');
  expect(result.current.toISOString()).toBe('2026-10-26T20:59:00.000Z');
  show('visible');
  expect(result.current.toISOString()).toBe('2026-10-27T05:00:00.000Z');
});

test('unmount clears the interval and the listener', () => {
  const remove = vi.spyOn(document, 'removeEventListener');
  const { unmount } = renderHook(() => useNow());
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
  expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
});

test('reads the server clock: a device two hours behind still shows the server time', () => {
  learnServerTime('Mon, 26 Oct 2026 22:59:00 GMT', deviceNowMs());
  const { result } = renderHook(() => useNow());
  expect(result.current.toISOString()).toBe('2026-10-26T22:59:00.000Z');
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(result.current.toISOString()).toBe('2026-10-26T23:00:00.000Z');
});

test('an answer that corrects the clock is followed at once, also by a few seconds', () => {
  const { result } = renderHook(() => useNow());
  act(() => learnServerTime('Mon, 26 Oct 2026 20:58:20 GMT', deviceNowMs()));
  expect(result.current.toISOString()).toBe('2026-10-26T20:58:20.000Z');
  act(() => learnServerTime('Mon, 26 Oct 2026 22:59:00 GMT', deviceNowMs()));
  expect(result.current.toISOString()).toBe('2026-10-26T22:59:00.000Z');
});

test('a door that opens in the second of the answer is seen open within two seconds', () => {
  vi.useFakeTimers({ now: new Date('2026-10-26T20:59:00.900Z') });
  const opensAt = new Date('2026-10-26T20:59:00.800Z');
  serverClock.setState(serverClock.getInitialState());
  act(() => learnServerTime('Mon, 26 Oct 2026 20:59:00 GMT', deviceNowMs()));
  const { result } = renderHook(() => useNow());
  expect(result.current < opensAt).toBe(true);
  act(() => {
    vi.advanceTimersByTime(2_000);
  });
  expect(result.current >= opensAt).toBe(true);
});
