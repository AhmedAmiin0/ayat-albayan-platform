import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { moneyText } from '@/features/finance/subscriptions';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { settled } from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';
import { dueLine } from '@/features/sales/sales-money/transfer/due-line';
import { SalesTransferStep } from '@/features/sales/sales-money/transfer/SalesTransferStep';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

beforeEach(() => mockApi.reset());

it('a package just made, paid in full without an answer: every line says that nothing is left', async () => {
  const server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
  render(
    <QueryClientProvider client={appClient()}>
      <SalesTransferStep
        fixed={OPEN_SUB}
        packages={[]}
        chat={{ phone: '+966500000001', canSend: false }}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
  await settled();
  const dialog = within(screen.getByRole('dialog'));
  const payOf = async (value: string) => {
    fireEvent.change(dialog.getByRole('textbox', { name: t.salesMoney.amount }), {
      target: { value },
    });
    fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.saveTransfer }));
    await settled();
  };
  server.answers.next('lost');
  await payOf('290');
  server.answers.next('answered');
  await payOf('65');
  expect(dialog.getByRole('alert').textContent).toContain(moneyText(0, 'SAR'));
  expect(dialog.queryByText(new RegExp(dueLine(OPEN_SUB)))).toBeNull();
  expect(server.booked()).toEqual([`${OPEN_SUB.id}: 290`]);
});
