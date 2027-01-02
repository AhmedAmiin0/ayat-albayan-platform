import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { useNow } from './use-now';

const remove = jest.fn();
let change: (s: AppStateStatus) => void = () => undefined;

beforeEach(() => {
  // Only the clock and the interval are fake, so the timer count is the hook's own.
  jest.useFakeTimers({
    now: new Date('2026-10-26T20:59:00Z'),
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
    ],
  });
  remove.mockClear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    change = handler;
    return { remove };
  });
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('ticks once a minute', async () => {
  const { result } = await renderHook(() => useNow());
  await act(async () => jest.advanceTimersByTime(60_000));
  expect(result.current.toISOString()).toBe('2026-10-26T21:00:00.000Z');
});

test('a shorter interval ticks every second (a live countdown)', async () => {
  const { result } = await renderHook(() => useNow(1000));
  await act(async () => jest.advanceTimersByTime(1000));
  expect(result.current.toISOString()).toBe('2026-10-26T20:59:01.000Z');
  await act(async () => jest.advanceTimersByTime(1000));
  expect(result.current.toISOString()).toBe('2026-10-26T20:59:02.000Z');
});

test('back to the foreground it reads the clock at once; going to the background does not', async () => {
  const { result } = await renderHook(() => useNow());
  jest.setSystemTime(new Date('2026-10-27T05:00:00Z'));
  await act(async () => change('background'));
  expect(result.current.toISOString()).toBe('2026-10-26T20:59:00.000Z');
  await act(async () => change('active'));
  expect(result.current.toISOString()).toBe('2026-10-27T05:00:00.000Z');
});

test('unmount clears the interval and removes the AppState listener', async () => {
  const { unmount } = await renderHook(() => useNow());
  expect(jest.getTimerCount()).toBe(1);
  await act(async () => unmount());
  expect(jest.getTimerCount()).toBe(0);
  expect(remove).toHaveBeenCalledTimes(1);
});

test('reads the server clock: a device two hours behind still shows the server time', async () => {
  learnServerTime('Mon, 26 Oct 2026 22:59:00 GMT', deviceNowMs());
  const { result } = await renderHook(() => useNow());
  expect(result.current.toISOString()).toBe('2026-10-26T22:59:00.000Z');
  await act(async () => jest.advanceTimersByTime(60_000));
  expect(result.current.toISOString()).toBe('2026-10-26T23:00:00.000Z');
});

test('an answer that corrects the clock is followed at once, and not after unmount', async () => {
  const { result, unmount } = await renderHook(() => useNow());
  await act(async () => learnServerTime('Mon, 26 Oct 2026 20:58:20 GMT', deviceNowMs()));
  expect(result.current.toISOString()).toBe('2026-10-26T20:58:20.000Z');
  await unmount();
  learnServerTime('Mon, 26 Oct 2026 22:59:00 GMT', deviceNowMs());
  expect(result.current.toISOString()).toBe('2026-10-26T20:58:20.000Z');
});
