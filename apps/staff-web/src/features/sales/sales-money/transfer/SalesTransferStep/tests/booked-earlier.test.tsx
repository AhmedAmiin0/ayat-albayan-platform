import { earlierWords } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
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
import { dueLine } from '@/features/sales/sales-money/transfer/due-line';

const mockApi = mockCall();
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const sentBody = z.looseObject({ clientRequestId: z.uuid(), attachments: z.array(z.string()) });
const said = earlierWords(t.payments, {
  amount: moneyText(80, 'SAR'),
  rest: moneyText(210, 'SAR'),
  same: false,
});
const rest = new RegExp(dueLine({ ...OPEN_SUB, paid: 80, due: 210 }));

describe('the amount was changed after a lost answer', () => {
  let server = salesMoneyServer([]);
  const sent = () =>
    mockApi
      .writes()
      .filter(({ path }) => path === '/sales/payments')
      .map(({ body }) => sentBody.parse(body));

  beforeEach(() => {
    server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
    mockApi.reset();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
    uploadToSignedUrl.mockResolvedValue({ data: {}, error: null });
  });

  /** 80 with a photo and a chat file is booked, its answer lost; then 65 is entered. */
  async function loseAndChange() {
    await openChat(appClient());
    const entry = openForm(MONEY_FORMS.transfer);
    const { dialog, pay } = entry;
    const type = (value: string) =>
      fireEvent.change(dialog.getByRole('textbox', { name: t.salesMoney.amount }), {
        target: { value },
      });
    const slip = new File([new Uint8Array(16)], 'slip.jpg', { type: 'image/jpeg' });
    fireEvent.change(dialog.getByLabelText(t.salesMoney.attachmentsAdd), {
      target: { files: [slip] },
    });
    fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.receiptFromChat }));
    await settled();
    fireEvent.click(dialog.getByRole('button', { name: (n) => n.startsWith('تحويل') }));
    await settled();
    server.answers.next('lost');
    type('80');
    await pay();
    server.answers.next('answered');
    type('65');
    return { ...entry, type };
  }

  it('says what is booked and left, and stays open for an amount typed on purpose', async () => {
    const { dialog, pay, stands } = await loseAndChange();
    await pay();
    await settled();
    expect(dialog.getByRole('alert').textContent).toBe(said);
    expect(stands()).toBe(true);
    expect(dialog.getAllByText(rest)).toHaveLength(2);
    const amount = dialog.getByRole('textbox', { name: t.salesMoney.amount });
    expect(amount).toHaveProperty('value', '');
    await pay();
    expect(dialog.getByText(t.salesMoney.error.amount)).toBeTruthy();
    expect(server.booked()).toEqual([`${OPEN_SUB.id}: 80`]);
  });

  it('names the true rest also when the family can not be read again', async () => {
    mockApi.onRead(({ path }) =>
      sent().length > 0 ? new Promise(() => undefined) : server.read({ method: 'GET', path }),
    );
    const { dialog, pay } = await loseAndChange();
    await pay();
    expect(dialog.getAllByText(rest)).toHaveLength(2);
  });

  it('the next press is a payment of its own with files of its own', async () => {
    const { pay, booked, type } = await loseAndChange();
    await pay();
    type('65');
    await pay();
    expect(booked()).toBe(true);
    expect(screen.queryByText(said)).toBeNull();
    expect(server.booked()).toEqual([`${OPEN_SUB.id}: 80`, `${OPEN_SUB.id}: 65`]);
    const [first, again, next] = sent();
    expect(again).toMatchObject({
      clientRequestId: first?.clientRequestId,
      attachments: first?.attachments,
    });
    expect(next?.attachments).toHaveLength(2);
    expect(next?.attachments.filter((path) => first?.attachments.includes(path))).toEqual([]);
  });
});
