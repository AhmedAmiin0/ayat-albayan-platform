// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { serverClock } from '../../../core/clock/server-clock.store';
import { useInstantPassed } from '../use-instant-passed';

const NOW = Date.parse('2026-10-05T16:49:00.000Z');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  serverClock.setState({ offsetMs: 0 });
});
afterEach(() => vi.useRealTimers());

describe('useInstantPassed: a server instant flips the UI at its time', () => {
  it('is false before the instant and turns true when it comes, by a timer', () => {
    const { result } = renderHook(() => useInstantPassed('2026-10-05T16:50:00.000Z'));
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(59_000);
    });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(result.current).toBe(true);
  });

  it('follows the server clock, not the device’s: a device 2 minutes slow sees it passed', () => {
    serverClock.setState({ offsetMs: 120_000 });
    expect(renderHook(() => useInstantPassed('2026-10-05T16:50:00.000Z')).result.current).toBe(
      true,
    );
  });

  it('no instant (an older server) counts as passed', () => {
    expect(renderHook(() => useInstantPassed(undefined)).result.current).toBe(true);
    expect(renderHook(() => useInstantPassed(null)).result.current).toBe(true);
  });

  it('an instant that arrives later (a join after a long preview) is timed from then', () => {
    const { result, rerender } = renderHook(({ at }) => useInstantPassed(at), {
      initialProps: { at: undefined as string | undefined },
    });
    act(() => {
      vi.setSystemTime(NOW + 10 * 60_000);
    });
    rerender({ at: '2026-10-05T17:04:00.000Z' });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    expect(result.current).toBe(true);
  });
});
