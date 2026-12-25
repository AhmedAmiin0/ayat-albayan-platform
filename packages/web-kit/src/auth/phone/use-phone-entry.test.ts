import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePhoneEntry } from './use-phone-entry';

describe('usePhoneEntry', () => {
  it('starts empty without a stored number', () => {
    const { result } = renderHook(() => usePhoneEntry());
    expect(result.current.typed).toBe('');
    expect(result.current.check.e164).toBeNull();
  });

  it('starts from a stored number, in its own country, and can be emptied', () => {
    const { result } = renderHook(() => usePhoneEntry('+201001234567'));
    expect(result.current.country.code).toBe('EG');
    expect(result.current.typed).toBe('1001234567');
    expect(result.current.check).toEqual({ state: 'ok', e164: '+201001234567' });
    act(() => result.current.setTyped(''));
    expect(result.current.check.e164).toBeNull();
  });
});
