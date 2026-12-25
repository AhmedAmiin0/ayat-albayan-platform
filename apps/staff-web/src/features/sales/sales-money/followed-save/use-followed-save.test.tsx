import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useFollowedSave } from './use-followed-save';

const drawn = () => new Promise<void>((done) => setTimeout(done, 0));
const settled = (change: () => void) =>
  act(async () => {
    change();
    await drawn();
    await drawn();
  });

/** One app whose server counts 40 as soon as it is sent, and then loses every answer. */
function app() {
  const client = new QueryClient();
  const ids: string[] = [];
  const onTheWay: (() => void)[] = [];
  let made = 0;
  const makeId = () => `r${(made += 1)}`;
  const save = (_paid: { amount: number }, id: string) =>
    new Promise<object>((_answer, lose) => {
      ids.push(id);
      onTheWay.push(() => lose(new TypeError('no answer')));
    });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const open = (first: number) => {
    const view = renderHook(
      ({ paid }) => useFollowedSave({ target: 'p1', standing: () => paid, makeId, save }),
      { initialProps: { paid: first }, wrapper },
    );
    return {
      close: view.unmount,
      press: () => settled(() => view.result.current.send({ amount: 40 })),
      readAgain: (paid: number) => settled(() => view.rerender({ paid })),
    };
  };
  const lose = () => settled(() => onTheWay.splice(0).forEach((drop) => drop()));
  return { ids, open, lose };
}

describe('useFollowedSave: the sum a save moved itself', () => {
  it('a form opened during the save repeats its id after the sum was read again', async () => {
    const { ids, open, lose } = app();
    const first = open(0);
    await first.press();
    first.close();
    const second = open(0);
    await lose();
    await second.readAgain(40);
    await second.press();
    expect(ids).toEqual(['r1', 'r1']);
  });

  it('a save lost twice is not the payment of a form opened on the sum it moved', async () => {
    const { ids, open, lose } = app();
    const first = open(0);
    await first.press();
    await lose();
    await first.readAgain(40);
    await first.press();
    await lose();
    first.close();
    await open(40).press();
    expect(ids).toEqual(['r1', 'r1', 'r2']);
  });

  it('takes the sum of now while the form follows nothing', async () => {
    const { ids, open, lose } = app();
    const first = open(0);
    await first.readAgain(40);
    await first.press();
    await lose();
    first.close();
    await open(40).press();
    expect(ids).toEqual(['r1', 'r1']);
  });
});
