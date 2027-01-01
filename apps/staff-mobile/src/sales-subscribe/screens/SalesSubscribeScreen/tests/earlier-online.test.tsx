import { quotedFor } from '@ab/money/testing';
import type { SalesMoneySubscriptionView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { familyOf, kid, salesQuote, soldSub } from '@/sales-subscribe/testing/fixtures';
import { linkQuote } from '@/sales-subscribe/testing/link-fixtures';
import { bookingServer, openFilled } from '@/test/one-booking';

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const pick = async (name: string) => fireEvent.press(await screen.findByRole('radio', { name }));
const { durations } = t.pricing;

const READS: Readonly<Record<string, unknown>> = {
  '/stripe/feature': { stripe: true },
  '/sales/subscriptions/teachers': [],
};

const server = bookingServer<SalesMoneySubscriptionView>(mockApi, {
  path: '/sales/subscriptions',
  book: ({ body }) => soldSub(body, 'sub-1'),
  read: ({ path }) => READS[path.split('?')[0] ?? ''] ?? familyOf(kid()),
  others: ({ path, body }) =>
    path === '/sales/payment-links/quote' ? linkQuote() : quotedFor(body, salesQuote),
});

test('the first package is named beside the transfer that made it, not beside a card link', async () => {
  const at = await openFilled(
    {
      server,
      ui: () => <SalesSubscribeScreen />,
      words: { save: t.salesMoney.saveSubscription, saving: t.salesMoney.saving },
      fill: () => pick(durations['60']),
      filled: () => expect(screen.getByRole('radio', { name: durations['60'] })).toBeChecked(),
      told: () => expect(screen.getByRole('alert')).toBeOnTheScreen(),
    },
    'lost',
  );
  await at.press();
  await at.settled();
  await pick(durations['30']);
  await at.press();
  await at.settled();
  expect(screen.getByRole('alert')).toBeOnTheScreen();
  await pick(t.salesMoney.payOnline);
  expect(screen.queryByRole('alert')).toBeNull();
  await pick(t.enums.paymentMethod.bank);
  expect(screen.getByRole('alert')).toBeOnTheScreen();
});
