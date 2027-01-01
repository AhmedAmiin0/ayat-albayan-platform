import { focusManager, type QueryClient } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import type { Fate, MoneyForm } from './one-booking.types';

/** Query and mutation results reach the screen on a timer. */
const drawn = () => act(async () => new Promise((draw) => setTimeout(draw, 0)));

async function open(form: MoneyForm, client: QueryClient = createTestQueryClient()) {
  const { unmount } = await renderWithQuery(form.ui(), client);
  const { server, words } = form;
  const button = () => screen.findByRole('button', { name: words.save, disabled: false });
  const read = async () => {
    await waitFor(() => expect(client.isFetching()).toBe(0));
    await drawn();
  };
  return {
    fill: async () => {
      await form.fill();
      await button();
    },
    press: async () => fireEvent.press(await button()),
    /** The second press comes before the screen has drawn the first. */
    pressTwice: async () => {
      const at = await button();
      await act(async () => void (await Promise.all([fireEvent.press(at), fireEvent.press(at)])));
    },
    /** The save has its answer, or will never have one, and the form shows it. */
    settled: async () => {
      await waitFor(() => expect(client.isMutating()).toBe(0));
      await read();
    },
    /** Another app is looked at, and the phone comes back to this one: the reads run again. */
    awayAndBack: async () => {
      const before = server.reading();
      await act(async () => {
        focusManager.setFocused(false);
        focusManager.setFocused(undefined);
      });
      await read();
      expect(server.reading()).toBeGreaterThan(before);
    },
    reopen: async () => {
      await unmount();
      return open(form, client);
    },
  };
}

/** The form is open and filled, and `fate` awaits its first save. */
export async function openFilled(form: MoneyForm, fate: Fate = 'answered') {
  const at = await open(form);
  await at.fill();
  form.server.next(fate);
  return at;
}
