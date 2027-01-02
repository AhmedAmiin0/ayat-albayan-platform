// @vitest-environment jsdom
import { onlineManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { ADDED, setup } from './place-harness';

afterEach(() => onlineManager.setOnline(true));

/** A write that waits for its answer. */
function heldWrite() {
  const answer = { ok: (): void => undefined, no: (): void => undefined };
  const write = () =>
    new Promise<object>((resolve, reject) => {
      answer.ok = () => resolve({ lessons: 1, family_told: true });
      answer.no = () => reject(new ApiError(500));
    });
  return { write, answer };
}

async function saved(write: () => Promise<object>) {
  const form = setup({ write });
  act(() => form.result.current.pick(ADDED));
  await waitFor(() => expect(form.result.current.isReady).toBe(true));
  act(() => form.result.current.save());
  return form;
}

describe('usePlaceSaving: whoever shows the form keeps it open until the answer', () => {
  it('only while this lesson saves, and no longer after a refusal', async () => {
    const { write, answer } = heldWrite();
    const { result, saving } = await saved(write);
    await waitFor(() => expect(saving.current).toEqual([true, false]));
    act(() => answer.no());
    await waitFor(() => expect(result.current.error).toBeInstanceOf(ApiError));
    expect(saving.current).toEqual([false, false]);
  });

  it('is over once it is done', async () => {
    const { write, answer } = heldWrite();
    const { saving, onDone } = await saved(write);
    await waitFor(() => expect(saving.current).toEqual([true, false]));
    act(() => answer.ok());
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    await waitFor(() => expect(saving.current).toEqual([false, false]));
  });

  it('without a connection it is refused at once, never held until one is back', async () => {
    const form = setup({ write: async () => Promise.reject(new Error('offline')) });
    act(() => form.result.current.pick(ADDED));
    await waitFor(() => expect(form.result.current.isReady).toBe(true));
    onlineManager.setOnline(false);
    act(() => form.result.current.save());
    await waitFor(() => expect(form.result.current.error).toBeInstanceOf(Error));
    expect(form.saving.current).toEqual([false, false]);
  });
});
