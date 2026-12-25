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

const drawn = () => new Promise((resolve) => setTimeout(resolve, 0));

/** An app whose server gives these answers one after another; a string is a lost one. */
export function packageApp(...answers: (Made | string)[]) {
  const ids: string[] = [];
  const save = async (_input: AskedPackage, id: string) => {
    ids.push(id);
    const answer = answers.shift() ?? 'no answer';
    if (typeof answer === 'string') throw new TypeError(answer);
    return answer;
  };
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const makeId = () => `r${new Set(ids).size + 1}`;
  /** `standing`: the packages that the form sees. */
  const open = (standing = '') => {
    const onAnswer = vi.fn();
    const answered = (made: Made, asked: AskedPackage) => onAnswer(made, asked);
    const options = { target: 'package s1', standing, makeId, save, onAnswer: answered };
    const { result, unmount } = renderHook(() => usePackageSave(options), { wrapper });
    const press = (asked: AskedPackage = ASKED) =>
      act(async () => {
        result.current.send(asked);
        for (let turn = 0; turn < 4; turn += 1) await drawn();
      });
    return { form: result, onAnswer, press, close: unmount };
  };
  return { ids, open };
}
