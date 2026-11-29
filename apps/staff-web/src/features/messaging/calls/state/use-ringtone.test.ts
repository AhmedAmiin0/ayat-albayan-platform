import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRingtone } from './use-ringtone';

const stop = vi.fn();
const start = vi.fn(() => ({ stop }));
vi.mock('@/features/messaging/calls/rtc/ringtone', () => ({ startRingtone: () => start() }));

beforeEach(() => {
  stop.mockClear();
  start.mockClear();
});

describe('useRingtone', () => {
  it('stays silent while nothing rings', () => {
    renderHook(() => useRingtone(false));
    expect(start).not.toHaveBeenCalled();
  });

  it('rings once and stops when the ringing ends', () => {
    const { rerender } = renderHook(({ on }) => useRingtone(on), { initialProps: { on: true } });
    expect(start).toHaveBeenCalledTimes(1);
    rerender({ on: false });
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('stops on unmount', () => {
    const { unmount } = renderHook(() => useRingtone(true));
    unmount();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
