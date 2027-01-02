// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { hasUnsentForms, unsentForms } from './unsent-forms.store';
import { useUnsentMark } from './use-unsent-mark';

const form = (id: string, first: boolean) =>
  renderHook((unsaved: boolean) => useUnsentMark(id, unsaved), { initialProps: first });

describe('useUnsentMark', () => {
  it('marks an open form only while it holds words the server does not have', () => {
    const a = form('a', false);
    expect(hasUnsentForms()).toBe(false);
    a.rerender(true);
    expect(hasUnsentForms()).toBe(true);
    a.rerender(false);
    expect(hasUnsentForms()).toBe(false);
  });

  it('a closed form is forgotten, the other one is not', () => {
    const a = form('a', true);
    const b = form('b', true);
    a.unmount();
    expect([...unsentForms.getState().ids]).toEqual(['b']);
    b.unmount();
    expect(hasUnsentForms()).toBe(false);
  });
});
