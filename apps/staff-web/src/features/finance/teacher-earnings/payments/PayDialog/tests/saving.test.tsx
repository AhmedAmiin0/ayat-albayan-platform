import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { moneyText } from '@/features/finance/subscriptions';
import { PayDialog } from '@/features/finance/teacher-earnings/payments/PayDialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset());

function openDialog() {
  const client = new QueryClient();
  const onClose = vi.fn();
  const owing = (outstanding: number) => (
    <QueryClientProvider client={client}>
      <PayDialog
        teacher={{ id: 't1', name: 'معلم' }}
        selected={new Map()}
        outstanding={outstanding}
        paid={100}
        onClose={onClose}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>
  );
  const { rerender } = render(owing(110));
  const dialog = within(screen.getByRole('dialog'));
  const cancel = () => dialog.getByRole<HTMLButtonElement>('button', { name: t.common.cancel });
  const tryToClose = () => {
    fireEvent.click(cancel());
    fireEvent.click(dialog.getByRole('button', { name: t.common.close }));
    fireEvent.keyDown(document, { key: 'Escape' });
  };
  const pay = () => fireEvent.click(dialog.getByRole('button', { name: t.earnings.confirm }));
  const owe = (outstanding: number) => rerender(owing(outstanding));
  return { dialog, cancel, tryToClose, pay, owe, onClose };
}

it('nothing closes the dialog while its save is under way; a refusal frees it', async () => {
  let answer: (value: unknown) => void = () => undefined;
  const pending = new Promise<unknown>((resolve) => (answer = resolve));
  mockApi.onWrite(() => pending);
  const { cancel, tryToClose, pay, onClose } = openDialog();
  pay();
  await vi.waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  await vi.waitFor(() => expect(cancel().disabled).toBe(true));
  tryToClose();
  expect(onClose).not.toHaveBeenCalled();
  answer(Promise.reject(new ApiError(409, { code: 'nothing_outstanding' })));
  expect(await screen.findByText(t.earnings.error.nothing_outstanding)).toBeTruthy();
  expect(cancel().disabled).toBe(false);
  tryToClose();
  expect(onClose).toHaveBeenCalledTimes(3);
});

it('someone else pays meanwhile: the summary says what is left, the press still goes out', async () => {
  const { dialog, pay, owe } = openDialog();
  const summary = (left: number) => `${t.earnings.payAll}: ${moneyText(left, 'EGP')}`;
  expect(dialog.getByText(summary(110))).toBeTruthy();
  owe(10);
  expect(dialog.getByText(summary(10))).toBeTruthy();
  expect(dialog.queryByText(summary(110))).toBeNull();
  pay();
  await vi.waitFor(() => expect(mockApi.writes()).toMatchObject([{ body: { amount: 110 } }]));
});
