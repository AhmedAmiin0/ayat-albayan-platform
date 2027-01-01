import { fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { moneyText } from '@/features/finance/subscriptions';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import {
  openChat,
  openForm,
  settled,
} from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';
import { earlierLine, sameLine } from '@/test/earlier-line';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const OTHER = { ...OPEN_SUB, id: '0b6a7c1e-1111-4a8e-9b00-000000000009', duration: 60 };
let server = salesMoneyServer([]);
beforeEach(() => {
  mockApi.reset();
  server = salesMoneyServer([student({ open: [OPEN_SUB, OTHER] })]);
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
});

const said = (amount: number) => earlierLine(moneyText(amount, OPEN_SUB.currency));

async function openFor(id: string) {
  await openChat(appClient());
  const form = openForm(MONEY_FORMS.transfer);
  const pick = (next: string) =>
    fireEvent.change(form.dialog.getByRole('combobox', { name: t.subscriptions.package }), {
      target: { value: next },
    });
  const amount = () =>
    form.dialog.getByRole<HTMLInputElement>('textbox', { name: t.salesMoney.amount });
  const type = (value: string) => fireEvent.change(amount(), { target: { value } });
  pick(id);
  return { ...form, pick, amount, type };
}

describe('another package and back, after a transfer without an answer', () => {
  it('the other half is not called booked while only the first is', async () => {
    const { dialog, pick, amount, type, pay, booked } = await openFor(OPEN_SUB.id);
    type('145');
    server.answers.next('lost');
    await pay();
    await settled();
    pick(OTHER.id);
    pick(OPEN_SUB.id);
    expect(amount().value).toBe('145');
    server.answers.next('answered');
    await pay();
    expect(dialog.getByText(sameLine(moneyText(145, OPEN_SUB.currency)))).toBeTruthy();
    expect(booked()).toBe(false);
    type('145');
    await pay();
    const half = `${OPEN_SUB.id}: 145`;
    expect([booked(), server.booked()]).toEqual([true, [half, half]]);
  });

  it('the rest is offered, also before the family is read again', async () => {
    const { dialog, pick, amount, type, pay } = await openFor(OPEN_SUB.id);
    type('80');
    mockApi.onRead(() => new Promise(() => undefined));
    server.answers.next('lost');
    await pay();
    server.answers.next('answered');
    type('65');
    await pay();
    expect(dialog.getByText(said(80))).toBeTruthy();
    pick(OTHER.id);
    pick(OPEN_SUB.id);
    expect(amount().value).toBe('210');
  });
});
