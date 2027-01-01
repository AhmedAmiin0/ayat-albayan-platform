import { focusManager, type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { SalesChatActions } from '@/features/sales/sales-money/SalesChatActions';
import { salesMoneyKeys } from '@/features/sales/keys';
import type { MoneyForm } from './money-forms';

const FAMILY = thread({ guardian_id: 'g-1', lead_id: null, lead_status: null });
/** The family's other number: a chat with a list of its own, of the same children. */
export const OTHER_CHAT = { ...FAMILY, phone_e164: '+966500000099' };

const drawn = () => new Promise<void>((done) => setTimeout(done, 0));
/** Answers on their way are in, and drawn. */
export const settled = () =>
  act(async () => {
    await drawn();
    await drawn();
  });

/** The family's chat with its money actions; the same `client` is the same open app. */
export async function openChat(client: QueryClient, chat = FAMILY) {
  const view = render(
    <QueryClientProvider client={client}>
      <InboxModeContext.Provider value="sales">
        <SalesChatActions thread={chat} />
      </InboxModeContext.Provider>
    </QueryClientProvider>,
  );
  await settled();
  return view;
}

/** Opens a form from the chat's actions, for its only child or package. */
export function openForm({ open, title, save, next }: Omit<MoneyForm, 'what' | 'family' | 'again'>) {
  open();
  const dialog = within(screen.getByRole('dialog', { name: title }));
  return {
    dialog,
    /** The button that saves, also while it says that it is saving. */
    button: () =>
      dialog.getByRole<HTMLButtonElement>('button', {
        name: (name) => [save, t.salesMoney.saving].includes(name),
      }),
    pay: async () => {
      fireEvent.click(dialog.getByRole('button', { name: save }));
      await settled();
    },
    /** The form stands with its button ready to be pressed again. */
    stands: () =>
      screen.queryByRole('dialog', { name: title }) !== null &&
      dialog.queryByRole<HTMLButtonElement>('button', { name: save })?.disabled === false,
    booked: () => screen.queryByRole('dialog', { name: next }) !== null,
  };
}

/** The app comes back from the background: what may be old is read again. */
export async function backToTheApp(client: QueryClient) {
  await client.invalidateQueries({ queryKey: salesMoneyKeys.all, refetchType: 'none' });
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await settled();
  focusManager.setFocused(undefined);
}
