import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { deviceNowMs } from '@ab/client-core';
import { useElapsedSince } from './use-elapsed-since';

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-12-18T10:00:00Z'),
    toFake: ['Date', 'setInterval', 'clearInterval'],
  });
});
afterEach(() => {
  vi.useRealTimers();
});

test('counts the time shown since the read, a tick at a time', () => {
  const readAt = deviceNowMs();
  const { result } = renderHook(() => useElapsedSince(readAt, 15_000));
  expect(result.current).toBe(0);
  act(() => {
    vi.advanceTimersByTime(45_000);
  });
  expect(result.current).toBe(45_000);
});

test('a fresher read restarts the count, never below zero', () => {
  const first = deviceNowMs();
  const { result, rerender } = renderHook(({ at }) => useElapsedSince(at, 15_000), {
    initialProps: { at: first },
  });
  act(() => {
    vi.advanceTimersByTime(30_000);
  });
  rerender({ at: first + 40_000 });
  expect(result.current).toBe(0);
});

test('no read yet (0) counts nothing', () => {
  const { result } = renderHook(() => useElapsedSince(0, 15_000));
  expect(result.current).toBe(0);
});
