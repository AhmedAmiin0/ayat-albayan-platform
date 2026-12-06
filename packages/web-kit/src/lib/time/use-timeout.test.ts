import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTimeout } from './use-timeout';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useTimeout', () => {
  it('calls the callback once after the delay', () => {
    const run = vi.fn();
    renderHook(() => useTimeout(run, 1000));
    act(() => void vi.advanceTimersByTime(999));
    expect(run).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(run).toHaveBeenCalledOnce();
  });

  it('does nothing without a callback', () => {
    const { unmount } = renderHook(() => useTimeout(undefined, 10));
    act(() => void vi.advanceTimersByTime(100));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a null delay pauses it and a new delay starts the countdown again', () => {
    const run = vi.fn();
    const initialProps: { ms: number | null } = { ms: 1000 };
    const { rerender } = renderHook(({ ms }) => useTimeout(run, ms), { initialProps });
    act(() => void vi.advanceTimersByTime(900));
    rerender({ ms: null });
    act(() => void vi.advanceTimersByTime(5000));
    expect(run).not.toHaveBeenCalled();
    rerender({ ms: 1000 });
    act(() => void vi.advanceTimersByTime(999));
    expect(run).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(run).toHaveBeenCalledOnce();
  });

  it('clears the pending timer on unmount', () => {
    const run = vi.fn();
    const { unmount } = renderHook(() => useTimeout(run, 1000));
    unmount();
    act(() => void vi.advanceTimersByTime(2000));
    expect(run).not.toHaveBeenCalled();
  });
});
