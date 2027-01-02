import { heldCalls } from '@ab/testing/held-calls';
import { act, waitFor } from '@testing-library/react';
import { expect, type Mock } from 'vitest';

// Test-only: a send stays on its way until the test answers or refuses it.
export function heldSend(send: Mock) {
  const calls = heldCalls();
  send.mockImplementation((method: string) =>
    method === 'POST' ? calls.hold() : new Promise(() => undefined),
  );
  const settled = async (settle: () => void) => {
    await waitFor(() => expect(calls.waiting()).toBe(1));
    await act(async () => {
      settle();
      await Promise.resolve();
    });
  };
  return {
    answer: (view: unknown) => settled(() => calls.answer(view)),
    refuse: (error: Error) => settled(() => calls.refuse(error)),
  };
}
