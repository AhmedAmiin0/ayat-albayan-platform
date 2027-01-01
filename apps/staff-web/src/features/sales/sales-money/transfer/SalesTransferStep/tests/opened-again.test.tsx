import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import {
  openChat,
  openForm,
  settled,
} from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';
import { wire } from '@/test/wire';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

let server = salesMoneyServer([]);
beforeEach(() => {
  mockApi.reset();
  server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
});

const OTHER = { ...OPEN_SUB, id: '0b6a7c1e-1111-4a8e-9b00-000000000009', duration: 60 };
const FIELDS = [t.salesMoney.amount, t.salesMoney.note];

async function open(client: ReturnType<typeof appClient>) {
  const view = await openChat(client);
  const entry = openForm(MONEY_FORMS.transfer);
  const field = (name: string) => entry.dialog.getByRole<HTMLInputElement>('textbox', { name });
  return {
    ...entry,
    type: (...values: string[]) =>
      values.forEach((value, i) => fireEvent.change(field(FIELDS[i] ?? ''), { target: { value } })),
    entered: () => FIELDS.map((name) => field(name).value),
    leave: view.unmount,
  };
}

/** 80 is on its way, the chat was left, and the form is open again. */
async function openedDuringTheSave() {
  const client = appClient();
  server.answers.next('held');
  const first = await open(client);
  first.type('80', 'من الأب');
  await first.pay();
  first.leave();
  return open(client);
}

describe('opened again while a transfer is on its way', () => {
  it('shows that transfer and not what is due, and is told its answer', async () => {
    const { entered, booked } = await openedDuringTheSave();
    expect(entered()).toEqual(['80', 'من الأب']);
    server.answers.answer();
    await settled();
    expect([booked(), server.booked()]).toEqual([true, [`${OPEN_SUB.id}: 80`]]);
  });

  it('keeps that entry when the answer is lost: the next press sends it again', async () => {
    const { entered, pay, booked } = await openedDuringTheSave();
    server.answers.lose();
    await settled();
    expect(entered()).toEqual(['80', 'من الأب']);
    server.answers.next('answered');
    await pay();
    expect([booked(), server.booked()]).toEqual([true, [`${OPEN_SUB.id}: 80`]]);
    const [lost, again] = mockApi.writes().filter(({ path }) => path === '/sales/payments');
    expect(again?.body).toEqual({ ...Object(lost?.body), paidAt: expect.any(String) });
  });

  it('stores its receipt from the chat anew for the payment after it', async () => {
    const client = appClient();
    const first = await open(client);
    fireEvent.click(first.dialog.getByRole('button', { name: t.salesMoney.receiptFromChat }));
    await settled();
    fireEvent.click(screen.getByRole('button', { name: /^تحويل/ }));
    await settled();
    first.type('80');
    server.answers.next('lost');
    await first.pay();
    first.type('65');
    server.answers.next('held');
    await first.pay();
    first.leave();
    const again = await open(client);
    server.answers.answer();
    await settled();
    server.answers.next('answered');
    again.type('65');
    await again.pay();
    expect([again.booked(), server.booked()]).toEqual([
      true,
      [`${OPEN_SUB.id}: 80`, `${OPEN_SUB.id}: 65`],
    ]);
  });

  it('keeps its file away from another package that is picked next', async () => {
    server = salesMoneyServer([student({ open: [OPEN_SUB, OTHER] })]);
    mockApi.onRead(server.read);
    const client = appClient();
    const pick = ({ dialog }: Awaited<ReturnType<typeof open>>, value: string) =>
      fireEvent.change(dialog.getByRole('combobox', { name: t.subscriptions.package }), {
        target: { value },
      });
    const first = await open(client);
    pick(first, OPEN_SUB.id);
    const slip = new File([new Uint8Array(16)], 'slip.jpg', { type: 'image/jpeg' });
    fireEvent.change(first.dialog.getByLabelText(t.salesMoney.attachmentsAdd), {
      target: { files: [slip] },
    });
    await settled();
    const upload = wire<never>();
    mockApi.onWrite(() => upload.promise);
    await first.pay();
    first.leave();
    const again = await open(client);
    pick(again, OPEN_SUB.id);
    expect(again.dialog.getByText('slip.jpg')).toBeTruthy();
    upload.reject(new TypeError('no answer'));
    await settled();
    pick(again, OTHER.id);
    expect(again.dialog.queryByText('slip.jpg')).toBeNull();
  });
});
