import { act, waitFor } from 'expo-router/testing-library';
import { heldCalls } from '@ab/testing/held-calls';
import type { mockCall } from '@ab/testing/mock-call';

// Test-only: the api keeps every write waiting; the answer ends the send once it is there.
export function heldSend(api: ReturnType<typeof mockCall>) {
  const calls = heldCalls();
  api.onWrite(({ method }) => (method === 'POST' ? calls.hold() : heldCalls().hold()));
  return async (settle: (send: typeof calls) => void) => {
    await waitFor(() => expect(calls.waiting()).toBe(1));
    await act(async () => {
      settle(calls);
      await Promise.resolve();
    });
  };
}
