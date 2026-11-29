import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useObjectUrl } from './use-object-url';

const create = vi.fn(() => 'blob:preview');
const revoke = vi.fn();
Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });

afterEach(() => {
  create.mockClear();
  revoke.mockClear();
});

const png = new File(['x'], 'a.png', { type: 'image/png' });
const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });

describe('useObjectUrl', () => {
  it('gives an image its object URL and revokes it on unmount', () => {
    const { result, unmount } = renderHook(() => useObjectUrl(png));
    expect(result.current).toBe('blob:preview');
    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:preview');
  });

  it('gives any other file no URL and revokes nothing', () => {
    const { result, unmount } = renderHook(() => useObjectUrl(pdf));
    expect(result.current).toBeNull();
    unmount();
    expect(create).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
  });
});
