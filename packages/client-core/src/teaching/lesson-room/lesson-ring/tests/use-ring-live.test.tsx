// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RingLiveInput } from '../lesson-ring.types';
import { useRingLive } from '../use-ring-live';
import { realtimeFake } from './realtime.test-util';

const LESSON = '00000000-0000-4000-8000-000000000001';
const KEY = ['ring', LESSON] as const;

function setup(over: Partial<RingLiveInput> = {}) {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  const f = realtimeFake();
  const input: RingLiveInput = {
    lessonId: LESSON,
    stateKey: KEY,
    ringing: false,
    nextEdgeMs: null,
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook((props: RingLiveInput) => useRingLive(f.realtime, props), {
    wrapper,
    initialProps: { ...input, ...over },
  });
  return { ...hook, f, invalidate, input: { ...input, ...over } };
}

describe('useRingLive', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('while a ring goes, an answer re-reads the state; unmount stops listening', () => {
    const { f, invalidate, unmount } = setup({ ringing: true });
    f.fire();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: KEY });
    unmount();
    expect(f.removeChannel).toHaveBeenCalledWith(f.channel);
  });

  it('does not listen while no ring goes', () => {
    const { f } = setup();
    expect(f.open).not.toHaveBeenCalled();
  });

  it('re-reads once at the next edge, and not after unmount', () => {
    const first = setup({ nextEdgeMs: 1_000 });
    vi.advanceTimersByTime(999);
    expect(first.invalidate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(first.invalidate).toHaveBeenCalledOnce();
    const second = setup({ nextEdgeMs: 1_000 });
    second.unmount();
    vi.advanceTimersByTime(1_000);
    expect(second.invalidate).not.toHaveBeenCalled();
  });

  it('a new edge replaces the old timer, and a ring ending unsubscribes', () => {
    const { f, invalidate, rerender, input } = setup({ ringing: true, nextEdgeMs: 5_000 });
    rerender({ ...input, ringing: false, nextEdgeMs: 2_000 });
    expect(f.removeChannel).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(2_000);
    expect(invalidate).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(3_000);
    expect(invalidate).toHaveBeenCalledOnce();
  });
});
