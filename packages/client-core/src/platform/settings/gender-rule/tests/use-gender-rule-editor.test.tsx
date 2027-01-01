// @vitest-environment jsdom
import { genderRuleRoutes, type GenderRuleView } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { genderRuleQuery } from '../gender-rule.query-options';
import { useGenderRuleEditor } from '../use-gender-rule-editor';

const stands: GenderRuleView = {
  ...{ on: true, changed: null, may_change: true, second: null, girls_with_man: 2 },
};
const request = vi.fn();
const call = callWith({ request });
const onSaved = vi.fn();

function open(view: GenderRuleView = stands) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(genderRuleRoutes.view.key.of({}), view);
  client.setQueryData(['students', 'list'], 'kept');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    (now: GenderRuleView) => useGenderRuleEditor({ call, view: now, onSaved }),
    {
      wrapper,
      initialProps: view,
    },
  );
  return { ...hook, client };
}
const sent = () => request.mock.calls.map(([{ method, body }]) => [method, body] as unknown[]);

describe('useGenderRuleEditor: one editor for the web and the phone (R-OPEN-03)', () => {
  beforeEach(() => {
    request.mockReset();
    onSaved.mockReset();
  });

  it('reads the rule at its own address', async () => {
    request.mockResolvedValue(stands);
    await expect(genderRuleQuery(call).queryFn()).resolves.toEqual(stands);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'GET', path: '/settings/gender-rule' }),
    );
  });

  it('rests until another answer is chosen, and again when the saved one is taken back', () => {
    const { result } = open();
    expect(result.current).toMatchObject({ chosen: true, canSave: false });
    act(() => result.current.submit());
    expect(request).not.toHaveBeenCalled();
    act(() => result.current.choose(false));
    expect(result.current).toMatchObject({ chosen: false, canSave: true });
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ chosen: true, canSave: false });
  });

  it('saves the stricter answer at once, with what was seen', async () => {
    const now = { ...stands, on: true };
    request.mockResolvedValue(now);
    const { result, client } = open({ ...stands, on: false });
    act(() => result.current.choose(true));
    act(() => result.current.submit());
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(now));
    expect(sent()).toEqual([['PUT', { on: true, seen: false, confirmed: false }]]);
    expect(result.current.isAsking).toBe(false);
    expect(client.getQueryData(genderRuleRoutes.view.key.of({}))).toEqual(now);
  });

  it('asks once more before the looser answer, and a no leaves the choice', async () => {
    request.mockResolvedValue({ ...stands, on: false });
    const { result } = open();
    act(() => result.current.choose(false));
    act(() => result.current.submit());
    expect(result.current.isAsking).toBe(true);
    expect(request).not.toHaveBeenCalled();
    act(() => result.current.stopAsking());
    expect(result.current).toMatchObject({ isAsking: false, chosen: false });
    act(() => result.current.submit());
    act(() => result.current.confirm());
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(sent()).toEqual([['PUT', { on: false, seen: true, confirmed: true }]]);
  });

  it('a saved rule makes every list that hangs on it old', async () => {
    request.mockResolvedValue({ ...stands, on: false });
    const { result, client } = open();
    act(() => result.current.choose(false));
    act(() => result.current.confirm());
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(client.getQueryState(['students', 'list'])?.isInvalidated).toBe(true);
  });

  it('a refusal closes the question, keeps the choice and reads the rule anew', async () => {
    const refusal = new ApiError(409, { code: 'gender_rule_changed' });
    request.mockRejectedValue(refusal);
    const { result, client, rerender } = open({ ...stands, on: false });
    act(() => result.current.choose(true));
    act(() => result.current.submit());
    await waitFor(() => expect(result.current.error).toBe(refusal));
    expect(result.current).toMatchObject({ isAsking: false, chosen: true });
    expect(onSaved).not.toHaveBeenCalled();
    expect(client.getQueryState(genderRuleRoutes.view.key.of({}))?.isInvalidated).toBe(true);
    rerender({ ...stands, on: true });
    expect(result.current).toMatchObject({ chosen: true, canSave: false });
    act(() => result.current.choose(false));
    expect(result.current.error).toBeNull();
  });
});
