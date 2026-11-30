import { describe, expect, it, vi } from 'vitest';
import { setTyped } from './stepper-value.helpers';

describe('setTyped', () => {
  it('sets a typed whole number', () => {
    const set = vi.fn();
    setTyped('7', set);
    expect(set).toHaveBeenCalledWith(7);
  });

  it('ignores an empty or non-numeric value', () => {
    const set = vi.fn();
    setTyped('', set);
    setTyped('x', set);
    expect(set).not.toHaveBeenCalled();
  });
});
