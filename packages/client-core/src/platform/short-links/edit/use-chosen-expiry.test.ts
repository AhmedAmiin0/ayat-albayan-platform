// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useChosenExpiry } from './use-chosen-expiry';

const opened = (days: number) =>
  renderHook((defaultDays: number) => useChosenExpiry(defaultDays), { initialProps: days });

describe('useChosenExpiry: how long an extended link runs', () => {
  it('starts at the default and follows the server’s own when it arrives', () => {
    const { result, rerender } = opened(7);
    expect(result.current.expiry).toEqual({ kind: 'days', days: 7 });
    rerender(10);
    expect(result.current.expiry).toEqual({ kind: 'days', days: 10 });
  });

  it('a choice stays when the server’s default arrives after it', () => {
    const { result, rerender } = opened(7);
    act(() => result.current.choose({ kind: 'days', days: 3 }));
    rerender(10);
    expect(result.current.expiry).toEqual({ kind: 'days', days: 3 });
  });
});
