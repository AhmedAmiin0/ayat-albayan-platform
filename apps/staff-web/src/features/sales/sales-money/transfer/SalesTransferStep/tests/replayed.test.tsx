import { fireEvent } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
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

const PART_PAID = { ...OPEN_SUB, paid: 50, due: OPEN_SUB.price - 50 };
beforeEach(() => mockApi.reset());

it('a transfer that never arrived, and a colleague paid meanwhile: its next press is booked', async () => {
  const client = appClient();
  const open = async () => {
    const view = await openChat(client);
    const entry = openForm(MONEY_FORMS.transfer);
    const field = entry.dialog.getByRole('textbox', { name: t.salesMoney.amount });
    fireEvent.change(field, { target: { value: '80' } });
    return { ...entry, leave: view.unmount };
  };
  const before = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  const now = salesMoneyServer([student({ open: [PART_PAID] })]);
  mockApi.onRead(before.read);
  const first = await open();
  mockApi.onWrite(() => Promise.reject(new TypeError('network')));
  mockApi.onRead(now.read);
  await first.pay();
  await settled();
  first.leave();
  mockApi.onWrite(now.write);
  const { pay, booked } = await open();
  await pay();
  expect([booked(), now.booked()]).toEqual([true, [`${OPEN_SUB.id}: 80`]]);
});

it('its day is corrected after a lost answer: what was booked is named, not called saved', async () => {
  const server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  mockApi.onRead(server.read);
  await openChat(appClient());
  const { dialog, pay, booked } = openForm(MONEY_FORMS.transfer);
  const enter = (name: string, value: string) =>
    fireEvent.change(dialog.getByLabelText(new RegExp(name)), { target: { value } });
  enter(t.salesMoney.amount, '80');
  mockApi.onWrite(async (call) => {
    await server.write(call);
    throw new TypeError('network');
  });
  await pay();
  enter(t.salesMoney.paidOn, '2026-09-20');
  mockApi.onWrite(server.write);
  await pay();
  expect([booked(), server.booked()]).toEqual([false, [`${OPEN_SUB.id}: 80`]]);
  expect(dialog.getByRole('alert').textContent).toContain('80');
});
