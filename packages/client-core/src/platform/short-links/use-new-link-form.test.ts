// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useNewLinkForm } from './use-new-link-form';

const opened = (days: number) =>
  renderHook((defaultDays: number) => useNewLinkForm(defaultDays), { initialProps: days });

describe('useNewLinkForm: what a new link starts from', () => {
  it('starts empty on the default days and follows the server’s own when they arrive', () => {
    const { result, rerender } = opened(7);
    expect(result.current.form).toMatchObject({ title: '', expiry: { kind: 'days', days: 7 } });
    rerender(10);
    expect(result.current.form.expiry).toEqual({ kind: 'days', days: 10 });
  });

  it('days that arrive late move the untouched fields only', () => {
    const { result, rerender } = opened(7);
    act(() => result.current.patch({ title: 'عرض' }));
    rerender(10);
    expect(result.current.form).toMatchObject({ title: 'عرض', expiry: { days: 10 } });
    act(() => result.current.patch({ expiry: { kind: 'days', days: 3 } }));
    rerender(30);
    expect(result.current.form).toMatchObject({ title: 'عرض', expiry: { days: 3 } });
  });
});
