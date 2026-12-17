import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useScrollLock } from './use-scroll-lock';

beforeEach(() => {
  document.body.style.overflow = 'auto';
});

describe('useScrollLock', () => {
  it('hides the page overflow while mounted and restores the value it found', () => {
    const { unmount } = renderHook(() => useScrollLock());
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('nested locks: the inner one hands back the outer lock, the outer one the page value', () => {
    const outer = renderHook(() => useScrollLock());
    const inner = renderHook(() => useScrollLock());
    inner.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    outer.unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
