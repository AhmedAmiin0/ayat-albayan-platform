import { fireEvent } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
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
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

beforeEach(() => mockApi.reset());

it('lost, refunded elsewhere, pressed again: every line names the rest of now', async () => {
  const client = appClient();
  const server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
  const open = async () => {
    const view = await openChat(client);
    const entry = openForm(MONEY_FORMS.transfer);
    const enter = (value: string) =>
      fireEvent.change(entry.dialog.getByRole('textbox', { name: t.salesMoney.amount }), {
        target: { value },
      });
    enter('80');
    return { ...entry, enter, leave: view.unmount };
  };
  server.answers.next('lost');
  const first = await open();
  await first.pay();
  first.leave();
  server.refund(OPEN_SUB.id, 80);
  await client.invalidateQueries();
  server.answers.next('answered');
  const { dialog, pay, enter } = await open();
  await pay();
  await settled();
  expect(dialog.getByRole('alert').textContent).toContain(moneyText(290, 'SAR'));
  expect(dialog.getAllByText(new RegExp(dueLine(OPEN_SUB)))).toHaveLength(2);
  enter('80');
  expect(dialog.getByText(new RegExp(moneyText(210, 'SAR')))).toBeTruthy();
});
