import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useScrollToHour } from '@ab/web-kit/schedule/calendar/use-scroll-to-hour';

function axisWith(top: number) {
  const axis = document.createElement('div');
  const row = document.createElement('div');
  row.dataset.hour = '18';
  row.scrollIntoView = vi.fn();
  row.getBoundingClientRect = () => ({ top, bottom: top + 88 }) as DOMRect;
  axis.append(row);
  return { ref: { current: axis }, row };
}

describe('useScrollToHour', () => {
  it('brings an hour below the screen into view', () => {
    const { ref, row } = axisWith(window.innerHeight + 200);
    renderHook(() => useScrollToHour(ref, { hour: 18, week: '2026-10-03' }));
    expect(row.scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' });
  });

  it('leaves the page alone when the hour is in sight or missing', () => {
    const { ref, row } = axisWith(100);
    renderHook(() => useScrollToHour(ref, { hour: 18, week: '2026-10-03' }));
    renderHook(() => useScrollToHour(ref, { hour: 9, week: '2026-10-03' }));
    expect(row.scrollIntoView).not.toHaveBeenCalled();
  });
});
