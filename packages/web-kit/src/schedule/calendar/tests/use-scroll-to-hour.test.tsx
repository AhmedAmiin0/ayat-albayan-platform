import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useScrollToHour } from '@ab/web-kit/schedule/calendar/use-scroll-to-hour';

function axisWith(top: number) {
  const axis = document.createElement('div');
  for (const hour of ['17', '18']) {
    const row = document.createElement('div');
    row.dataset.hour = hour;
    row.scrollIntoView = vi.fn();
    row.getBoundingClientRect = () => ({ top, bottom: top + 88 }) as DOMRect;
    axis.append(row);
  }
  const row = (hour: string) => axis.querySelector<HTMLElement>(`[data-hour="${hour}"]`);
  return { ref: { current: axis }, row };
}

describe('useScrollToHour', () => {
  it('brings an hour below the screen into view', () => {
    const { ref, row } = axisWith(window.innerHeight + 200);
    renderHook(() => useScrollToHour(ref, { hour: 18, week: '2026-10-03' }));
    expect(row('18')?.scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' });
  });

  it('leaves the page alone when the hour is in sight or missing', () => {
    const { ref, row } = axisWith(100);
    renderHook(() => useScrollToHour(ref, { hour: 18, week: '2026-10-03' }));
    renderHook(() => useScrollToHour(ref, { hour: 9, week: '2026-10-03' }));
    expect(row('18')?.scrollIntoView).not.toHaveBeenCalled();
  });

  it('does not scroll again when the hour moves on within the same week', () => {
    const { ref, row } = axisWith(window.innerHeight + 200);
    const { rerender } = renderHook((at) => useScrollToHour(ref, at), {
      initialProps: { hour: 17, week: '2026-10-03' },
    });
    rerender({ hour: 18, week: '2026-10-03' });
    expect(row('17')?.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(row('18')?.scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls once more when another week is shown', () => {
    const { ref, row } = axisWith(window.innerHeight + 200);
    const { rerender } = renderHook((at) => useScrollToHour(ref, at), {
      initialProps: { hour: 17, week: '2026-10-03' },
    });
    rerender({ hour: 18, week: '2026-10-10' });
    expect(row('18')?.scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
