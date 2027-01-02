import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { type AskedPackage, type SavedPackage, usePackageSave } from '..';

interface Made extends SavedPackage {
  id: string;
}

export const TODAY = '2026-12-25';

/** Twelve lessons of 45 minutes at the price on screen, from the day that the form opens on. */
export const ASKED: AskedPackage = {
  pricing: { tier: 'standard', duration: 45, discount: 0 },
  startsOn: TODAY,
  expectedPrice: 180,
};

/** What the server makes of `ASKED`. */
export const MADE: Made = {
  id: 'p1',
  status: 'unpaid',
  package: '12',
  duration: 45,
  lessons_total: 12,
  price: 180,
  starts_on: TODAY,
  paid: 0,
};

/** The same for an hour, and what the server makes of that. */
export const LONGER: AskedPackage = {
  ...ASKED,
  pricing: { ...ASKED.pricing, duration: 60 },
  expectedPrice: 235,
};
export const MADE_LONGER: Made = { ...MADE, id: 'p2', duration: 60, price: 235 };

const drawn = () => new Promise((resolve) => setTimeout(resolve, 0));

/** An app whose server gives these answers one after another; a string is a lost one. */
export function packageApp(...answers: (Made | string | Promise<Made>)[]) {
  const ids: string[] = [];
  const save = async (_input: AskedPackage, id: string) => {
    ids.push(id);
    const answer = await (answers.shift() ?? 'no answer');
    if (typeof answer === 'string') throw new TypeError(answer);
    return answer;
  };
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const makeId = () => `r${new Set(ids).size + 1}`;
  /** `standing`: the packages that the form sees; `entered`: what is picked on it. */
  const open = (standing = '', entered: AskedPackage | null = ASKED) => {
    const onAnswer = vi.fn();
    const answered = (made: Made, asked: AskedPackage) => onAnswer(made, asked);
    const options = { makeId, save, onAnswer: answered };
    let at = { target: 'package s1', standing, entered };
    const { result, rerender, unmount } = renderHook(
      (now: typeof at) => usePackageSave({ ...options, ...now }),
      { wrapper, initialProps: at },
    );
    const show = (next: Partial<typeof at>) => rerender((at = { ...at, ...next }));
    const enter = (picked: AskedPackage | null) => show({ entered: picked });
    const settle = (change: () => void) =>
      act(async () => {
        change();
        for (let turn = 0; turn < 4; turn += 1) await drawn();
      });
    const press = (asked: AskedPackage = ASKED) =>
      settle(() => {
        enter(asked);
        result.current.send(asked);
      });
    return { form: result, onAnswer, press, show, enter, settle, close: unmount };
  };
  return { ids, open };
}
