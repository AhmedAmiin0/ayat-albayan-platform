import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFreeHeight } from '@ab/web-kit/schedule/calendar/use-free-height';

function Probe() {
  const ref = useRef<HTMLDivElement>(null);
  const height = useFreeHeight(ref);
  return (
    <div ref={ref} data-testid="probe">
      {height ?? 'none'}
    </div>
  );
}

const placeAt = (top: number) =>
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    top,
    bottom: top,
    left: 0,
    right: 0,
    width: 0,
    height: 0,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });

describe('useFreeHeight', () => {
  afterEach(() => vi.restoreAllMocks());

  it('fills from the element to the bottom of the window, less the page gap', () => {
    placeAt(200);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(1000);
    render(<Probe />);
    expect(screen.getByTestId('probe').textContent).toBe('776');
  });

  it('keeps the natural height when the window is too short to fill', () => {
    placeAt(500);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
    render(<Probe />);
    expect(screen.getByTestId('probe').textContent).toBe('none');
  });
});
