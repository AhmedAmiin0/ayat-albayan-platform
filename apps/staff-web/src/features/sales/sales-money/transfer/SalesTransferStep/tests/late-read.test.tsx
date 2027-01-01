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
import { wire as onTheWay } from '@/test/wire';
import { earlierLine } from '@/test/earlier-line';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
beforeEach(() => {
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
});

it('the list that counts a lost transfer comes under the open form: it is not booked again', async () => {
  const client = appClient();
  const open = async () => {
    const view = await openChat(client);
    const entry = openForm(MONEY_FORMS.transfer);
    const field = entry.dialog.getByRole('textbox', { name: t.salesMoney.amount });
    fireEvent.change(field, { target: { value: '80' } });
    return { ...entry, leave: view.unmount };
  };
  const first = await open();
  const gate = onTheWay<undefined>();
  mockApi.onRead((seen) => gate.promise.then(() => server.read(seen)));
  server.answers.next('lost');
  await first.pay();
  first.leave();

  server.answers.next('answered');
  const { dialog, pay, booked } = await open();
  gate.resolve(undefined);
  await settled();
  await pay();
  const said = earlierLine(moneyText(80, OPEN_SUB.currency));
  expect(dialog.getByText(said)).toBeTruthy();
  expect([booked(), server.booked()]).toEqual([false, [`${OPEN_SUB.id}: 80`]]);
});
