import { fireEvent } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import { openChat, openForm } from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

beforeEach(() => mockApi.reset());

it('an empty date says why and is never sent, so a later lost answer is still found', async () => {
  const server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  mockApi.onRead(server.read);
  await openChat(appClient());
  const { dialog, pay, booked } = openForm(MONEY_FORMS.transfer);
  const day = dialog.getByLabelText<HTMLInputElement>(new RegExp(t.salesMoney.paidOn));
  const { value } = day;
  fireEvent.change(day, { target: { value: '' } });
  await pay();
  expect(dialog.getByText(t.common.required)).toBeTruthy();
  expect(day.getAttribute('aria-invalid')).toBe('true');
  fireEvent.change(day, { target: { value } });
  mockApi.onWrite(async (call) => {
    await server.write(call);
    throw new TypeError('network');
  });
  await pay();
  expect(dialog.queryByText(t.common.required)).toBeNull();
  mockApi.onWrite(server.write);
  await pay();
  expect([booked(), server.booked()]).toEqual([true, [`${OPEN_SUB.id}: 290`]]);
  expect(mockApi.writes()).toHaveLength(2);
});

it.each([
  ['0026-10-12', t.payments.dayTooEarly],
  ['2999-01-01', t.payments.dayInFuture],
])('the day %s says why it is refused under its field, and is never sent', async (value, why) => {
  mockApi.onRead(salesMoneyServer([student({ open: [OPEN_SUB] })]).read);
  await openChat(appClient());
  const { dialog, pay } = openForm(MONEY_FORMS.transfer);
  const day = dialog.getByLabelText<HTMLInputElement>(new RegExp(t.salesMoney.paidOn));
  fireEvent.change(day, { target: { value } });
  await pay();
  expect(day.getAttribute('aria-describedby')).toContain(dialog.getByText(why).id);
  expect(day.getAttribute('aria-invalid')).toBe('true');
  expect(mockApi.writes()).toEqual([]);
});
