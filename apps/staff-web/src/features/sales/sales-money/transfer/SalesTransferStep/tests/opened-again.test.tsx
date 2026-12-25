import { fireEvent } from '@testing-library/react';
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
});
