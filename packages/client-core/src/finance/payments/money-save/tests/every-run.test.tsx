// @vitest-environment jsdom
import { type FormLine, holdsInEveryRun, type Told } from '@ab/testing/money-runs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, it, vi } from 'vitest';
import { REMEMBERED_MS, useMoneySave } from '../use-money-save';

interface Paid {
  amount: number;
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** A bare form on the piece: an amount, a button, and the sum that the app read last. */
function bareForm(line: FormLine) {
  const client = new QueryClient();
  const told: Told[] = [];
  let made = 0;
  const pass = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const typed = { amount: 0 };
  const draw = () =>
    renderHook(
      () =>
        useMoneySave<Paid, Paid & { replayed: boolean }>({
          target: 'payment p1',
          standing: line.paid(),
          makeId: () => `r${(made += 1)}`,
          save: ({ amount }, id) => line.send(id, amount),
          replayed: ({ replayed }) => replayed,
          fits: ({ amount }, { input }) => amount === input.amount && amount === typed.amount,
          onAnswer: (_booked, _input, { asked, mark }) =>
            told.push({ said: asked ? 'recorded' : 'earlier', id: mark.clientRequestId }),
        }),
      { wrapper },
    );
  let view: ReturnType<typeof draw> | undefined;
  return {
    open: async () => {
      view = draw();
      await pass(0);
      return true;
    },
    close: async () => {
      view?.unmount();
      view = undefined;
    },
    enter: async (amount: number) => {
      if (!view?.result.current.sending) typed.amount = amount;
      view?.rerender();
    },
    press: () => {
      const form = view?.result.current;
      // A new payment waits for the sum of now, as in every form on the piece.
      if (form && !form.blocked && (form.known || line.isFresh())) form.send({ ...typed });
    },
    settle: async () => {
      await pass(1);
      view?.rerender();
    },
    anHour: () => pass(REMEMBERED_MS + 1),
    told: () => told.splice(0),
  };
}

it('one wish is booked once, and the form says only what the server holds', async () => {
  await holdsInEveryRun(bareForm, { runs: 400 });
}, 60_000);
