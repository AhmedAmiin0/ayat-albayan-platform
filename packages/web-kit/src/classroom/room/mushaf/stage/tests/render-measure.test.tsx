import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
  afterEach(() => vi.restoreAllMocks());

  it('ends after the frame that paints the page, not at commit', () => {
    const measure = vi.spyOn(performance, 'measure');
    const { next } = frames();
    renderHook(() => useRenderMeasure());
    expect(measure).not.toHaveBeenCalled();
    next();
    expect(measure).not.toHaveBeenCalled();
    next();
    expect(measure).toHaveBeenCalledOnce();
    expect(measure.mock.calls[0]?.[0]).toBe('mushaf-render');
  });

  it('measures nothing when the page goes before it was painted', () => {
    const measure = vi.spyOn(performance, 'measure');
    const { next } = frames();
    const { unmount } = renderHook(() => useRenderMeasure());
    unmount();
    next();
    next();
    expect(measure).not.toHaveBeenCalled();
  });
});
