// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import type { SavedPackage } from '.';
import { usePackageSave } from '.';

interface Made extends SavedPackage {
  id: string;
}

const drawn = () => new Promise((resolve) => setTimeout(resolve, 0));

/** An open form, on a server that gives these answers one after another; a string is a loss. */
function formOn(...answers: (Made | string)[]) {
  const ids: string[] = [];
  const onAnswer = vi.fn();
  const save = async (_input: { day: string }, id: string) => {
    ids.push(id);
    const answer = answers.shift() ?? 'no answer';
    if (typeof answer === 'string') throw new TypeError(answer);
    return answer;
  };
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const options = { target: 'package s1', standing: '', save, onAnswer };
  const makeId = () => `r${new Set(ids).size + 1}`;
  const { result } = renderHook(() => usePackageSave({ ...options, makeId }), { wrapper });
  const press = (day = 'monday') =>
    act(async () => {
      result.current.send({ day });
      for (let turn = 0; turn < 4; turn += 1) await drawn();
    });
  return { form: result, ids, onAnswer, press };
}

it('hands on the package that was made', async () => {
  const made: Made = { id: 'p1', status: 'active' };
  const { form, onAnswer, press } = formOn(made);
  expect(form.current.saved).toBeUndefined();
  await press();
  expect(form.current.saved).toEqual(made);
  expect(onAnswer.mock.calls).toEqual([[made, { day: 'monday' }]]);
});

it('makes a new package when the lost one was cancelled since', async () => {
  const cancelled: Made = { id: 'p1', status: 'cancelled' };
  const made: Made = { id: 'p2', status: 'active' };
  const { form, ids, onAnswer, press } = formOn('no answer', cancelled, made);
  await press();
  expect(form.current.error).toEqual(new TypeError('no answer'));
  await press('tuesday');
  expect(ids).toEqual(['r1', 'r1', 'r2']);
  expect(form.current.saved).toEqual(made);
  expect(onAnswer.mock.calls).toEqual([[made, { day: 'tuesday' }]]);
});

it('calls no cancelled package saved, not even while the new one is on its way', async () => {
  const { form, onAnswer, press } = formOn({ id: 'p1', status: 'cancelled' });
  await press();
  expect(form.current).toMatchObject({ saved: undefined, error: new TypeError('no answer') });
  expect(onAnswer).not.toHaveBeenCalled();
});
