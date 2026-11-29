import type { SalesFamilyStudent } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import { expect, type Mock, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { answer } from '@/features/sales/sales-money/payment-link/link.fixture';
import { student } from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import { ref, TEACHERS, TRIAL } from './SalesSubscribeStep.online.fixture';

interface Api {
  read: Mock;
  write: Mock;
}

/** The subscribe step switched to online payment, with the reference price shown. */
export async function online(
  { read: apiFetch, write: apiSend }: Api,
  students: SalesFamilyStudent[] = [student({ teacher_id: TRIAL })],
) {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  routeFetch(apiFetch, [
    ['/stripe/feature', { stripe: true }],
    ['/settings', {}],
    ['/sales/money/chat-receipts', []],
    ['/sales/subscriptions/teachers', TEACHERS],
  ]);
  answer(apiSend);
  renderWithClient(
    <SalesMoneyFlow
      start="subscribe"
      students={students}
      phone={PHONE}
      canSend
      onClose={vi.fn()}
    />,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.salesMoney.newSubscription }));
  const method = within(await dialog.findByRole('group', { name: t.payments.method }));
  expect(
    method.getByRole('button', { name: t.enums.paymentMethod.bank, pressed: true }),
  ).toBeTruthy();
  fireEvent.click(method.getByRole('button', { name: t.salesMoney.payOnline }));
  expect(await screen.findByText(ref)).toBeTruthy();
  return dialog;
}
