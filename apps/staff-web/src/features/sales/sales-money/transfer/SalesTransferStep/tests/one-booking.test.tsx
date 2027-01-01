import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
import { dueLine } from '@/features/sales/sales-money/transfer/due-line';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const OTHER = { ...OPEN_SUB, id: '0b6a7c1e-1111-4a8e-9b00-000000000009', duration: 60 };
const never = () => new Promise<never>(() => undefined);

describe('a transfer is booked once, and for its own package', () => {
  let server = salesMoneyServer([]);
  let client: QueryClient = appClient();
  const serve = (...open: (typeof OPEN_SUB)[]) => {
    server = salesMoneyServer([student({ open })]);
    client = appClient();
    mockApi.reset();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
  };
  const openTransfer = async () => {
    const view = await openChat(client);
    const entry = openForm(MONEY_FORMS.transfer);
    const picker = () =>
      entry.dialog.getByRole<HTMLSelectElement>('combobox', { name: t.subscriptions.package });
    return {
      ...entry,
      leave: view.unmount,
      picker,
      pick: (id: string) => fireEvent.change(picker(), { target: { value: id } }),
      type: (value: string) =>
        fireEvent.change(entry.dialog.getByRole('textbox', { name: t.salesMoney.amount }), {
          target: { value },
        }),
    };
  };

  beforeEach(() => serve(OPEN_SUB));
  afterEach(() => onlineManager.setOnline(true));

  it('after a lost answer another package is a payment of its own', async () => {
    serve(OPEN_SUB, OTHER);
    server.answers.next('lost');
    const { pick, pay, booked } = await openTransfer();
    pick(OPEN_SUB.id);
    await pay();
    server.answers.next('answered');
    pick(OTHER.id);
    await pay();
    expect(booked()).toBe(true);
    expect(server.booked()).toEqual([`${OPEN_SUB.id}: 290`, `${OTHER.id}: 290`]);
  });

  it('a package that the lost try has paid stays the one picked', async () => {
    serve(OPEN_SUB, OTHER);
    server.answers.next('lost');
    const { pick, picker, pay, booked } = await openTransfer();
    pick(OPEN_SUB.id);
    await pay();
    expect(picker().selectedOptions[0]?.value).toBe(OPEN_SUB.id);
    server.answers.next('answered');
    await pay();
    expect(booked()).toBe(true);
    expect(server.booked()).toEqual([`${OPEN_SUB.id}: 290`]);
  });

  it('nothing can be picked, cancelled or closed while it saves', async () => {
    serve(OPEN_SUB, OTHER);
    server.answers.next('held');
    const { dialog, pick, picker, pay, booked } = await openTransfer();
    pick(OPEN_SUB.id);
    await pay();
    expect(picker().closest('fieldset')?.disabled).toBe(true);
    const cancel = dialog.getByRole<HTMLButtonElement>('button', { name: t.common.cancel });
    expect(cancel.disabled).toBe(true);
    fireEvent.click(dialog.getByRole('button', { name: t.common.close }));
    expect(screen.queryByRole('dialog', { name: t.salesMoney.stepTransfer })).toBeTruthy();
    server.answers.answer();
    await settled();
    expect(booked()).toBe(true);
  });

  it('offline it fails at once, says what is known, and can be closed', async () => {
    server.answers.next('lost');
    const { dialog, pay } = await openTransfer();
    onlineManager.setOnline(false);
    await pay();
    expect(dialog.getByRole('alert').textContent).toBe(t.payments.mobile.offline);
    fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the answer moves on though the family is still being read again', async () => {
    const { pay, booked } = await openTransfer();
    mockApi.onRead(never);
    await pay();
    expect(booked()).toBe(true);
  });

  it('opened during the save, lost and read again with it: still the same payment', async () => {
    server.answers.next('held');
    const first = await openTransfer();
    first.type('80');
    await first.pay();
    first.leave();
    const { dialog, type, pay, booked } = await openTransfer();
    server.answers.lose();
    await settled();
    const rest = dueLine({ ...OPEN_SUB, paid: 80, due: 210 });
    expect(dialog.getAllByText(new RegExp(rest))).toHaveLength(2);
    server.answers.next('answered');
    type('80');
    await pay();
    expect([booked(), server.booked()]).toEqual([true, [`${OPEN_SUB.id}: 80`]]);
  });

  it('lost twice and opened again on the sum it moved: it is named, then the next one is booked', async () => {
    server.answers.next('lost');
    const first = await openTransfer();
    first.type('80');
    await first.pay();
    await first.pay();
    first.leave();
    server.answers.next('answered');
    const { type, pay } = await openTransfer();
    type('80');
    await pay();
    expect(server.booked()).toEqual([`${OPEN_SUB.id}: 80`]);
    await pay();
    expect(server.booked()).toEqual([`${OPEN_SUB.id}: 80`, `${OPEN_SUB.id}: 80`]);
  });
});
