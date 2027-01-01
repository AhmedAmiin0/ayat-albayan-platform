import { afterEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { LINK_QUOTE } from '@/features/sales/sales-money/payment-link/link.fixture';
import { student } from '@/features/sales/sales-money/sales-money-fixture';
import { openSale } from '@/features/sales/sales-money/subscribe/testing/open-sale';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

afterEach(() => vi.unstubAllEnvs());

it('the first package is named beside the transfer that made it, not beside a card link', async () => {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  const server = salesMoneyServer([student()]);
  mockApi.onRead((sent) =>
    sent.path === '/stripe/feature' ? { stripe: true } : server.read(sent),
  );
  mockApi.onWrite((sent) =>
    sent.path === '/sales/payment-links/quote' ? LINK_QUOTE : server.write(sent),
  );
  const { dialog, pay, ofMinutes, tap } = await openSale(appClient(), MONEY_FORMS.package);
  server.answers.next('lost');
  await pay();
  ofMinutes('60');
  server.answers.next('answered');
  await pay();
  expect(dialog.getByRole('alert')).toBeTruthy();
  tap(t.salesMoney.payOnline);
  expect(dialog.queryByRole('alert')).toBeNull();
  tap(t.enums.paymentMethod.bank);
  expect(dialog.getByRole('alert')).toBeTruthy();
});
