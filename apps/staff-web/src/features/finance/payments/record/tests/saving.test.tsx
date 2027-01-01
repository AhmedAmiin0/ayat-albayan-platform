import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset());

function openAndSave() {
  let answer: (value: unknown) => void = () => undefined;
  const pending = new Promise<unknown>((resolve) => (answer = resolve));
  mockApi.onWrite(() => pending);
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecordPaymentDialog subscription={WEEKLY} onClose={onClose} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  const cancel = () => dialog.getByRole<HTMLButtonElement>('button', { name: t.common.cancel });
  const tryToClose = () => {
    fireEvent.click(cancel());
    fireEvent.click(dialog.getByRole('button', { name: t.common.close }));
    fireEvent.keyDown(document, { key: 'Escape' });
  };
  return { answer, cancel, tryToClose, onClose, onSaved };
}

it('nothing closes the dialog while its save is under way; a refusal frees it', async () => {
  const { answer, cancel, tryToClose, onClose } = openAndSave();
  await vi.waitFor(() => expect(cancel().disabled).toBe(true));
  tryToClose();
  expect(onClose).not.toHaveBeenCalled();
  answer(Promise.reject(new ApiError(409, { code: 'subscription_cancelled' })));
  expect(await screen.findByText(t.payments.error.subscription_cancelled)).toBeTruthy();
  expect(cancel().disabled).toBe(false);
  tryToClose();
  expect(onClose).toHaveBeenCalledTimes(3);
});

it('the answer ends the save', async () => {
  const { answer, cancel, onClose, onSaved } = openAndSave();
  await vi.waitFor(() => expect(cancel().disabled).toBe(true));
  answer(PAYMENT);
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  await vi.waitFor(() => expect(cancel().disabled).toBe(false));
  expect(onClose).not.toHaveBeenCalled();
});
