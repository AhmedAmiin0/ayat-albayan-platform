import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { referenceLine } from '@/sales-subscribe/payment-link/link-text';
import { familyOf, KID, kid, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const pl = t.paymentLinks;
const OPEN = {
  id: '7c000000-0000-4000-8000-0000000000a1',
  package: '8' as const,
  duration: 45 as const,
  lessons_total: 8,
  starts_on: '2026-11-20',
  price: 260,
  currency: 'SAR',
};
const created = () =>
  mockApiSend.mock.calls.find((c: unknown[]) => c[1] === '/sales/payment-links')?.[2];
const radio = (name: string | RegExp) => screen.findByRole('radio', { name });

function serve(open = [OPEN]) {
  const reads: Record<string, unknown> = {
    '/stripe/feature': { stripe: true },
    '/sales/subscriptions/teachers': [],
  };
  const sends: Record<string, unknown> = {
    '/sales/payment-links/quote': linkQuote({ open_packages: open }),
    '/sales/subscriptions/quote': salesQuote,
  };
  mockApiFetch.mockImplementation(
    async (path: string) => reads[path.split('?')[0] ?? path] ?? familyOf(kid()),
  );
  mockApiSend.mockImplementation(async (_m: string, path: string) => sends[path] ?? paymentLink());
}

async function online() {
  await renderWithQuery(<SalesSubscribeScreen />);
  await fireEvent.press(await radio(t.salesMoney.payOnline));
}

const create = async () =>
  fireEvent.press(await screen.findByRole('button', { name: pl.create, disabled: false }));

beforeEach(() => {
  jest.clearAllMocks();
  serve();
});

test('«pay this package» is preselected: its price is the reference and the link names it', async () => {
  await online();
  expect(await screen.findByText(referenceLine(260, 'SAR'))).toBeTruthy();
  expect((await radio(new RegExp(pl.target.existing))).props.accessibilityState.checked).toBe(true);
  await create();
  await waitFor(() =>
    expect(created()).toMatchObject({ studentId: KID, subscriptionId: OPEN.id, amount: 260 }),
  );
});

test('«a new package»: the calculator price, no package id', async () => {
  await online();
  await fireEvent.press(await radio(pl.target.fresh));
  expect(await screen.findByText(referenceLine(180, 'SAR'))).toBeTruthy();
  await create();
  await waitFor(() => expect(created()).toMatchObject({ amount: 180 }));
  expect(created()).not.toHaveProperty('subscriptionId');
});

test('no open package: nothing to choose', async () => {
  serve([]);
  await online();
  expect(await screen.findByText(referenceLine(180, 'SAR'))).toBeTruthy();
  expect(screen.queryByRole('radio', { name: pl.target.fresh })).toBeNull();
});

test.each([
  'duplicate_open_package',
  'renewal_overlaps_current',
  'used_before_on_renewal',
  'link_already_open',
  'package_not_unpaid',
  'has_payments',
  'subscription_not_found',
] as const)('a refusal %s says what to do', async (code) => {
  await online();
  await screen.findByText(referenceLine(260, 'SAR'));
  mockApiSend.mockRejectedValueOnce(new ApiError(409, { code }));
  await create();
  expect(await screen.findByText(pl.error[code])).toBeTruthy();
});
