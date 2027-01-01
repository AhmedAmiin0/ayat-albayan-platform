// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useMoneySave } from '../use-money-save';

const BOOKED = { amount: 40 };
const PRESSES = 5;
const drawn = () => new Promise((next) => setTimeout(next, 5));

let root: Root;
beforeEach(() => {
  // React draws by itself here, as in a browser: `act` would close the gap that is pressed in.
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  root.unmount();
  vi.unstubAllGlobals();
});

/** The real button, pressed again the moment that it is on again. */
async function pressedAsSoonAsOn(fits: boolean) {
  const ids: string[] = [];
  const amounts: string[] = [];
  const Form = () => {
    const [amount, setAmount] = useState('40');
    const form = useMoneySave<typeof BOOKED, typeof BOOKED>({
      target: 'payment p1',
      standing: 0,
      makeId: () => `r${ids.length + 1}`,
      save: async (_input, id) => {
        ids.push(id);
        await drawn();
        return BOOKED;
      },
      fits: () => fits,
      onAnswer: () => setAmount('none'),
    });
    const press = () => {
      amounts.push(amount);
      form.send(BOOKED);
    };
    return <button disabled={form.blocked} onClick={press} />;
  };
  root.render(
    <QueryClientProvider client={new QueryClient()}>
      <Form />
    </QueryClientProvider>,
  );
  await drawn();
  const button = document.querySelector('button') ?? expect.fail('no button');
  const press = () => {
    if (button.disabled || ids.length >= PRESSES) return;
    button.click();
  };
  const watcher = new MutationObserver(press);
  watcher.observe(button, { attributes: true });
  press();
  for (let i = 0; i < 10 * PRESSES; i += 1) await drawn();
  watcher.disconnect();
  return { ids, amounts };
}

it('a press as soon as the button is on sends nothing once the save was answered as asked', async () => {
  expect((await pressedAsSoonAsOn(true)).ids).toEqual(['r1']);
});

it('after another booking was answered the button is on only with what the form made of it', async () => {
  const { ids, amounts } = await pressedAsSoonAsOn(false);
  expect(ids).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
  expect(amounts).toEqual(['40', 'none', 'none', 'none', 'none']);
});
