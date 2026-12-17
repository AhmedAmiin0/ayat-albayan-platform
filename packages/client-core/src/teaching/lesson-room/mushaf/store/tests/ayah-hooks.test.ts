// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafStore } from '../mushaf-store';
import { useMushafAyah, useMushafCanPoint, useMushafOpen } from '../use-mushaf-ayah';

describe('one ayah and the pointing permission', () => {
  it('follows the shading of its own ayah only', () => {
    const mushaf = createMushafStore(TEACHER);
    const { result } = renderHook(() => useMushafAyah(mushaf, '2:5'));
    expect(result.current).toEqual({ shaded: false, canShade: true });
    act(() => mushaf.shade('2:6', true));
    expect(result.current.shaded).toBe(false);
    act(() => mushaf.shade('2:5', true));
    expect(result.current.shaded).toBe(true);
  });

  it('a student may point and shade only while allowed; the page open state follows', () => {
    const mushaf = createMushafStore(STUDENT);
    const { result } = renderHook(() => ({
      point: useMushafCanPoint(mushaf),
      ayah: useMushafAyah(mushaf, '2:5'),
      open: useMushafOpen(mushaf),
    }));
    expect(result.current).toEqual({
      point: false,
      ayah: { shaded: false, canShade: false },
      open: false,
    });
    act(() => {
      mushaf.receive({ t: 'open', on: true, p: 2 }, TEACHER);
      mushaf.receive({ t: 'perm', student: true }, TEACHER);
    });
    expect(result.current).toEqual({
      point: true,
      ayah: { shaded: false, canShade: true },
      open: true,
    });
  });
});
