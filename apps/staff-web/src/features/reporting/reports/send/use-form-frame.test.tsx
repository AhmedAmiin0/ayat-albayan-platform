import { StudentFormContext } from '@ab/client-core';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useFormFrame } from './use-form-frame';

/** Tailwind's spacing step, in px. */
const STEP = 4;
/** Border, padding, the name, a reason of two lines in its box, the button and the gaps. */
const TALLEST_BAR = 1 + 24 + 20 + 8 + (40 + 20) + 8 + 48;

const frame = (name: string | null) =>
  renderHook(() => useFormFrame(), {
    wrapper: ({ children }) => (
      <StudentFormContext value={{ name, sent: vi.fn(), tell: vi.fn() }}>
        {children}
      </StudentFormContext>
    ),
  }).result.current;

describe('useFormFrame', () => {
  it('the focused field stays clear of the bar, and its label too, while a reason stands in it', () => {
    const step = Number(/scroll-mb-(\d+)/.exec(frame('A').article)?.[1]);
    expect(step * STEP).toBeGreaterThanOrEqual(TALLEST_BAR + 44);
  });

  it('one student: the bar holds only inside the footer, so nothing is covered', () => {
    expect(frame(null).article).toBe('grid');
  });
});
