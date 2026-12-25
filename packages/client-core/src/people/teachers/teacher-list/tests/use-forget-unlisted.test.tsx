// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForgetUnlisted } from '../use-forget-unlisted';

const MAN = { id: 'man' };
const WOMAN = { id: 'woman' };

function forgets(id: string | undefined, options: readonly { id: string }[] | undefined) {
  const forget = vi.fn();
  const { rerender } = renderHook(() => useForgetUnlisted({ id, options, forget }));
  rerender();
  return forget.mock.calls.length;
}

describe('useForgetUnlisted: a teacher picked before the list changed', () => {
  it('is forgotten once when the list no longer holds the teacher', () => {
    expect(forgets('man', [WOMAN])).toBe(1);
    expect(forgets('man', [])).toBe(1);
  });

  it('stays while the list holds the teacher or was not read', () => {
    expect(forgets('man', [WOMAN, MAN])).toBe(0);
    expect(forgets('man', undefined)).toBe(0);
  });

  it('nobody picked: nothing to forget', () => {
    expect(forgets(undefined, [WOMAN])).toBe(0);
  });
});
