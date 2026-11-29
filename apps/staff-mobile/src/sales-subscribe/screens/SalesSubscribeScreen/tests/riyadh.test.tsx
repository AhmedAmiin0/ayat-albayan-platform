import { screen, waitFor, fireEvent } from '@testing-library/react-native';
import { t, money } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { familyOf, kid, openSub, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// Regression: the default day is the academy's (Riyadh) day the API checks, not the family's.

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.answer('GET', '/sales/subscriptions/teachers', []);
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (mockPath: string) => mockApiFetch(mockPath),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+447700900123', tz: 'Europe/London' }),
}));

const m = t.salesMoney;
const lastBody = () =>
  mockApiSend.mock.calls.filter((c: unknown[]) => c[1] === '/sales/subscriptions').at(-1)?.[2] as Record<string, unknown> | undefined;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-10-12T21:30:00Z'), advanceTimers: true });
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(async (path: string) =>
    path === '/auth/me'
      ? { role: 'sales', permissions: ['self.sales_money', 'subscriptions.set_start_date'] }
      : familyOf(kid()),
  );
  mockApiSend.mockImplementation(async (_m: string, path: string) =>
    path === '/sales/subscriptions/quote' ? salesQuote : openSub(),
  );
});
afterEach(() => jest.useRealTimers());

test('a London family at 21:30 UTC: «اليوم» is Riyadh 2026-10-13 and is accepted', async () => {
  await renderWithQuery(<SalesSubscribeScreen />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(money(180, 'SAR'))).toBeTruthy();
  expect(await screen.findByText(localDay('2026-10-13'))).toBeTruthy();
  fireEvent.press(await screen.findByRole('button', { name: m.saveSubscription, disabled: false }));
  await waitFor(() => expect(lastBody()).toMatchObject({ startsOn: '2026-10-13' }));
  expect(screen.queryByText(m.error.start_date_past)).toBeNull();
});
