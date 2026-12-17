import { deviceNowMs } from '@ab/client-core';
import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { useElapsedSince } from './use-elapsed-since';

let change: (s: AppStateStatus) => void = () => undefined;

beforeEach(() => {
  jest.useFakeTimers({
    now: new Date('2026-12-18T10:00:00Z'),
    doNotFake: ['setTimeout', 'clearTimeout', 'setImmediate', 'clearImmediate', 'nextTick'],
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    change = handler;
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('counts the time shown since the read, a tick at a time', async () => {
  const readAt = deviceNowMs();
  const { result } = await renderHook(() => useElapsedSince(readAt, 15_000));
  expect(result.current).toBe(0);
  await act(async () => jest.advanceTimersByTime(45_000));
  expect(result.current).toBe(45_000);
});

test('back from the background it counts the paused time at once', async () => {
  const readAt = deviceNowMs();
  const { result } = await renderHook(() => useElapsedSince(readAt, 15_000));
  jest.setSystemTime(new Date('2026-12-18T10:20:00Z'));
  await act(async () => change('active'));
  expect(result.current).toBe(20 * 60_000);
});

test('no read yet (0) counts nothing; a fresher read never goes below zero', async () => {
  const { result, rerender } = await renderHook(
    ({ at }: { at: number }) => useElapsedSince(at, 15_000),
    { initialProps: { at: 0 } },
  );
  expect(result.current).toBe(0);
  await rerender({ at: deviceNowMs() + 40_000 });
  expect(result.current).toBe(0);
});
