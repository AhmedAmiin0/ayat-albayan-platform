import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { studentSubscriptionsQuery } from '@/features/finance/subscriptions/api';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { signedIn } from '@/test/signed-in';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const { student } = WEEKLY;
const OLD = { items: [WEEKLY], total: 1, page: 1, pageSize: 100 };
const AFTER = { ...OLD, items: [{ ...WEEKLY, paid: 100 }] };

beforeEach(() => mockApi.reset());

/** The student's packages are known from before a payment of theirs. */
function openOnOldList(read: () => unknown) {
  const client = signedIn();
  client.setQueryData(studentSubscriptionsQuery(student.id).queryKey, OLD);
  mockApi.onRead(({ path }) => (path.startsWith('/subscriptions') ? read() : {}));
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <RecordPaymentDialog student={student} onClose={onClose} onSaved={vi.fn()} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const amount = () => dialog.getByLabelText<HTMLInputElement>(new RegExp(t.payments.amount));
  const button = (name: string) => dialog.getByRole<HTMLButtonElement>('button', { name });
  return { dialog, amount, button, onClose };
}

it('no package is taken from the old list: the sums are the ones read now', async () => {
  let answer: (list: unknown) => void = () => undefined;
  const { amount, button } = openOnOldList(() => new Promise((resolve) => (answer = resolve)));
  expect(button(t.payments.record).disabled).toBe(true);
  expect(amount().value).toBe('');
  await act(async () => answer(AFTER));
  await vi.waitFor(() => expect(amount().value).toBe('45'));
  expect(button(t.payments.record).disabled).toBe(false);
});

it('packages that could not be read are said, and none is taken', async () => {
  const { dialog, button } = openOnOldList(() => {
    throw new TypeError('network');
  });
  expect(await dialog.findByText(t.common.error)).toBeTruthy();
  expect(button(t.payments.record).disabled).toBe(true);
});

it('student and package stay as they are while their payment is on its way', async () => {
  const { dialog, amount, button } = openOnOldList(() => AFTER);
  await vi.waitFor(() => expect(amount().value).toBe('45'));
  const packages = () =>
    dialog.getByRole<HTMLSelectElement>('combobox', {
      name: new RegExp(t.payments.mobile.chooseSubscription),
    });
  await vi.waitFor(() => expect(packages().disabled).toBe(false));
  mockApi.onWrite(() => new Promise<never>(() => undefined));
  fireEvent.click(button(t.payments.record));
  await vi.waitFor(() => expect(button(t.payments.uploading).disabled).toBe(true));
  expect(packages().disabled).toBe(true);
  expect(button(t.finance.changeStudent).disabled).toBe(true);
});
