import { describe, expect, it, vi } from 'vitest';
import { openOnly } from './open-only';

describe('openOnly', () => {
  it('stops the row click and opens the teacher', () => {
    const onOpen = vi.fn();
    const stopPropagation = vi.fn();
    openOnly(onOpen, 't1')({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledWith('t1');
  });

  it('opens nothing until clicked', () => {
    const onOpen = vi.fn();
    openOnly(onOpen, 't1');
    expect(onOpen).not.toHaveBeenCalled();
  });
});
