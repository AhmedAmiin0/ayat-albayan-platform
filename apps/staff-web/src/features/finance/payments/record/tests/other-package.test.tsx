import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { studentLabel } from '@/features/finance/subscriptions';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';
import { wire } from '@/test/wire';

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

async function open(client = appClient()) {
  const onSaved = vi.fn();
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <RecordPaymentDialog student={WEEKLY.student} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  await dialog.findByText(
    t.payments.mobile.recordFor.replace('{student}', studentLabel(WEEKLY.student)),
  );
  return {
    ...{ dialog, onSaved, leave: unmount },
    save: () => fireEvent.click(dialog.getByRole('button', { name: t.payments.record })),
    choose: (id: string) =>
      fireEvent.change(
        dialog.getByRole('combobox', { name: new RegExp(t.payments.mobile.chooseSubscription) }),
        { target: { value: id } },
      ),
  };
}

/** The first package is paid and booked, its answer never comes. */
async function openAndLose() {
  const window = await open();
  mockApi.onWrite(({ body }) => {
    server.book(body);
    throw new TypeError('network');
  });
  window.save();
  expect(await window.dialog.findByText(t.payments.mobile.offline)).toBeTruthy();
  mockApi.onWrite(({ body }) => server.book(body));
  return window;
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
  const { choose, save, onSaved } = await openAndLose();
  choose('sub-3');
  save();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  choose('sub-1');
  save();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(2));
  expect(server.booked()).toEqual(['sub-1: 145', 'sub-3: 145']);
});

it('what an earlier try booked is said beside its own package only', async () => {
  const { dialog, choose, save } = await openAndLose();
  const said = new RegExp(t.payments.bookedEarlier.split('{amount}')[1] ?? 'none');
  mockApi.onWrite(() => ({ ...PAYMENT, amount: 80 }));
  save();
  expect(await dialog.findByText(said)).toBeTruthy();
  choose('sub-3');
  expect(dialog.queryByText(said)).toBeNull();
});

it('a payment found on its way keeps its note away from the package picked next', async () => {
  const client = appClient();
  const first = await open(client);
  const answer = wire<never>();
  mockApi.onWrite(() => answer.promise);
  const noteOf = ({ dialog }: typeof first) =>
    dialog.getByLabelText<HTMLInputElement>(new RegExp(t.payments.note));
  fireEvent.change(noteOf(first), { target: { value: 'من الأب' } });
  first.save();
  await vi.waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  first.leave();
  const again = await open(client);
  await vi.waitFor(() => expect(noteOf(again).value).toBe('من الأب'));
  answer.reject(new TypeError('network'));
  await again.dialog.findByText(t.payments.mobile.offline);
  again.choose('sub-3');
  expect(noteOf(again).value).toBe('');
});
