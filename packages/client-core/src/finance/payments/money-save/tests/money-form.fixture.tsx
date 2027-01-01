import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { forgetMoneySaves } from '../forget-money-saves';
import { onTheWay } from '../on-the-way';
import type { MoneySaveOptions, MoneySend } from '../money-save.types';
import { useMoneySave } from '../use-money-save';

interface Paid {
  amount: number;
  /** What the server says of the booking; an older one leaves it out. */
  replayed?: boolean;
}

/** The form's own options, which a test may change. */
type Shown = Partial<
  Pick<MoneySaveOptions<Paid, Paid>, 'target' | 'standing' | 'fits' | 'noTwins' | 'mayBeThis'>
>;

interface Asked {
  id: string;
  amount: number;
  inDoubt: boolean;
  answer: (booked: Paid) => Promise<void>;
  lose: () => Promise<void>;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The cache tells its readers on a tick of its own, which is over once a second one has passed. */
const settled = (change: () => void) =>
  act(async () => {
    change();
    await tick();
    await tick();
  });

/** The app: one mutation cache, whatever form is open, and a server that answers when told to. */
export function moneyApp() {
  const client = new QueryClient();
  const asked: Asked[] = [];
  let made = 0;
  const makeId = () => `r${(made += 1)}`;
  const settledSaves = vi.fn();
  const effects = {
    onSettled: (booked?: Paid, _error?: Error | null, sent?: MoneySend<Paid>) =>
      settledSaves(booked, sent?.input),
  };
  const save = (input: Paid, id: string, inDoubt: boolean) =>
    new Promise<Paid>((resolve, reject) => {
      asked.push({
        id,
        amount: input.amount,
        inDoubt,
        answer: (booked) => settled(() => resolve(booked)),
        lose: () => settled(() => reject(new TypeError('no answer'))),
      });
    });
  const replayed = (booked: Paid) => booked.replayed;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const open = (first: Shown = {}) => {
    const onAnswer = vi.fn();
    const at = { target: 'payment p1', standing: 0, ...first };
    const view = renderHook(
      (props: typeof at) =>
        useMoneySave({
          ...{ ...props, makeId, save, effects, replayed },
          onAnswer: (answer, input) => onAnswer(answer, input),
        }),
      {
        initialProps: at,
        wrapper,
      },
    );
    const press = (...amounts: number[]) =>
      settled(() => amounts.forEach((amount) => view.result.current.send({ amount })));
    const show = (next: Shown) => view.rerender({ ...at, ...next });
    return { form: view.result, onAnswer, press, show, close: view.unmount };
  };
  return {
    asked,
    open,
    forget: (target: string) => forgetMoneySaves(client, target),
    onTheWay: (target = 'payment p1') =>
      client.getMutationCache().find(onTheWay(target))?.state.variables?.input,
    settled: settledSaves,
    ids: () => asked.map(({ id }) => id),
  };
}
