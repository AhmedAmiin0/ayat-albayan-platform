import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { studentLabel } from '@/features/finance/subscriptions';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const SISTER = { id: 'stu-2', code: 'AB-0184', name: 'مريم' };
const PACKAGES = [
  WEEKLY,
  { ...WEEKLY, id: 'sub-2', student: SISTER },
  { ...WEEKLY, id: 'sub-3', duration: 60 },
];
const reads = (path: string) => {
  const items = path.startsWith('/students')
    ? [{ ...SISTER, guardian_name: 'أم سهيلة' }]
    : PACKAGES.filter(({ student }) => path.includes(`studentId=${student.id}`));
  return { items, total: items.length, page: 1, pageSize: 100 };
};
let server = paymentsServer();

beforeEach(() => {
  mockApi.reset();
  server = paymentsServer();
  mockApi.onRead(({ path }) => reads(path));
});

/** The first package is paid and booked, its answer never comes. */
async function openAndLose() {
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={appClient()}>
      <RecordPaymentDialog student={WEEKLY.student} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const save = () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
  await dialog.findByText(
    t.payments.mobile.recordFor.replace('{student}', studentLabel(WEEKLY.student)),
  );
  mockApi.onWrite(({ body }) => {
    server.book(body);
    throw new TypeError('network');
  });
  save();
  expect(await dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
  mockApi.onWrite(({ body }) => server.book(body));
  return { dialog, save, onSaved };
}

it("after a lost answer the sister's package is a payment of its own", async () => {
  const { dialog, save, onSaved } = await openAndLose();
  fireEvent.click(dialog.getByRole('button', { name: t.finance.changeStudent }));
  fireEvent.change(dialog.getByRole('searchbox'), { target: { value: SISTER.name } });
  fireEvent.click(await dialog.findByRole('button', { name: new RegExp(SISTER.name) }));
  await dialog.findByText(t.payments.mobile.recordFor.replace('{student}', studentLabel(SISTER)));
  save();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(server.booked()).toEqual(['sub-1: 145', 'sub-2: 145']);
});

it('so is another package of the same student; back on the first, it is the first payment', async () => {
  const { dialog, save, onSaved } = await openAndLose();
  const choose = (id: string) =>
    fireEvent.change(
      dialog.getByRole('combobox', { name: new RegExp(t.payments.mobile.chooseSubscription) }),
      { target: { value: id } },
    );
  choose('sub-3');
  save();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  choose('sub-1');
  save();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(2));
  expect(server.booked()).toEqual(['sub-1: 145', 'sub-3: 145']);
});

it('what an earlier try booked is said beside its own package only', async () => {
  const { dialog, save } = await openAndLose();
  const said = new RegExp(t.payments.bookedEarlier.split('{amount}')[1] ?? 'none');
  mockApi.onWrite(() => ({ ...PAYMENT, amount: 80 }));
  save();
  expect(await dialog.findByText(said)).toBeTruthy();
  fireEvent.change(
    dialog.getByRole('combobox', { name: new RegExp(t.payments.mobile.chooseSubscription) }),
    { target: { value: 'sub-3' } },
  );
  expect(dialog.queryByText(said)).toBeNull();
});
