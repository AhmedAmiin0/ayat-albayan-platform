// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useRuleNotice } from './use-rule-notice';

const now = { on: true, changed: null, may_change: true, second: null, girls_with_man: 0 };

it('shows the saved rule in place of the other message, until it is closed', () => {
  const drop = vi.fn();
  const { result } = renderHook(() => useRuleNotice({ isShown: false, drop }));
  act(() => result.current.show(now));
  expect(drop).toHaveBeenCalledOnce();
  expect(result.current.saved).toBe(now);
  act(() => result.current.dismiss());
  expect(result.current.saved).toBeNull();
});

it('a newer message takes its place for good', () => {
  const view = renderHook(({ isShown }) => useRuleNotice({ isShown, drop: vi.fn() }), {
    initialProps: { isShown: false },
  });
  act(() => view.result.current.show(now));
  view.rerender({ isShown: true });
  view.rerender({ isShown: false });
  expect(view.result.current.saved).toBeNull();
});
