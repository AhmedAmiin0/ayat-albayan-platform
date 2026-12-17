import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRenderMeasure } from '@ab/web-kit/classroom/room/mushaf/stage/use-render-measure';

function frames() {
  const queue = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    id += 1;
    queue.set(id, cb);
    return id;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((at) => void queue.delete(at));
  const next = () => {
    const due = [...queue.values()];
    queue.clear();
    due.forEach((cb) => cb(performance.now()));
  };
  return { next };
}

describe('the page render measure', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ends in a task right after the painting frame, not at commit or a frame later', () => {
    const measure = vi.spyOn(performance, 'measure');
    const { next } = frames();
    renderHook(() => useRenderMeasure());
    expect(measure).not.toHaveBeenCalled();
    expect(measure).not.toHaveBeenCalled();
    next();
    expect(measure).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(measure).toHaveBeenCalledOnce();
    expect(measure.mock.calls[0]?.[0]).toBe('mushaf-render');
  });

  it('measures nothing when the page goes before it was painted', () => {
    const measure = vi.spyOn(performance, 'measure');
    const { next } = frames();
    const { unmount } = renderHook(() => useRenderMeasure());
    next();
    unmount();
    vi.runAllTimers();
    expect(measure).not.toHaveBeenCalled();
  });
});
