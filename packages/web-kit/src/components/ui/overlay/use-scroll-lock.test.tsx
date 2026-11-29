import { renderHook } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { useScrollLock } from './use-scroll-lock';

afterEach(() => {
  document.body.style.overflow = '';
});

it('locks the page while mounted and gives back its own overflow on unmount', () => {
  document.body.style.overflow = 'scroll';
  const { unmount } = renderHook(() => useScrollLock());
  expect(document.body.style.overflow).toBe('hidden');
  unmount();
  expect(document.body.style.overflow).toBe('scroll');
});
