import { SETTING_DEFAULTS } from '@ab/settings';
import { screen, waitFor } from '@testing-library/react-native';
import { ApiError, t, palette } from '@ab/mobile-kit';
import { packageFrom } from '@/core/lib/money/format';
import { balanceOf, page, payment, subscription } from '@/payments/fixtures';
import { renderWithQuery } from '@/test/query';
import { BalanceCard } from '@/students/profile/BalanceCard/BalanceCard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const left = (remaining: number) =>
  balanceOf(
    subscription({
      status: 'active',
      paid: 145,
      balance: { ...subscription().balance, lessons_used: 4 - remaining, remaining },
    }),
  );

/** GET /students/s1/balance, /settings and /payments, as the card asks for them. */
function serve(balance: unknown, threshold = 2) {
  mockApi.onRead(async ({ path }) => {
    if (path === '/students/s1/balance') return balance;
    if (path === '/settings') return { ...SETTING_DEFAULTS, renewal_alert_remaining: threshold };
    if (path.startsWith('/payments?')) return { ...page([payment()]), totals: [] };
    throw new ApiError(404);
  });
}

beforeEach(() => jest.clearAllMocks());

const colorOf = (text: string) => {
  const style: unknown = screen.getByText(text).props.style;
  return (Array.isArray(style) ? Object.assign({}, ...style) : style).color as string;
};

test('3 left: ink, the package, what is used and paid, the status («سجّل دفعة» moved)', async () => {
  serve(left(3));
  await renderWithQuery(<BalanceCard studentId="s1" />);
  expect(await screen.findByText('بقيت 3 حلقات')).toBeTruthy();
  expect(colorOf('بقيت 3 حلقات')).toBe(palette.light.ink);
  expect(screen.getByText(`${t.enums.packageSize['4']} · 1 من 4 حلقة`)).toBeTruthy();
  expect(screen.getByText(/دُفع /)).toBeTruthy();
  expect(screen.getByText(t.enums.subscriptionStatus.active)).toBeTruthy();
  // Recording a payment is now a row of the course card (PayRow).
  expect(screen.queryByRole('button', { name: t.payments.mobile.record })).toBeNull();
});

test('2 left (the renewal threshold): saffron «بقيت حلقتان»', async () => {
  serve(left(2));
  await renderWithQuery(<BalanceCard studentId="s1" />);
  expect(await screen.findByText('بقيت حلقتان')).toBeTruthy();
  expect(colorOf('بقيت حلقتان')).toBe(palette.light.act);
});

test('the threshold comes from the settings', async () => {
  serve(left(3), 3);
  await renderWithQuery(<BalanceCard studentId="s1" />);
  await screen.findByText(t.payments.title);
  expect(colorOf('بقيت 3 حلقات')).toBe(palette.light.act);
});

test('the latest payments under the card', async () => {
  serve(left(3));
  await renderWithQuery(<BalanceCard studentId="s1" />);
  expect(await screen.findByText(t.payments.title)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/payments?studentId=s1&pageSize=5',
  });
  expect(screen.getByText(`${t.enums.paymentMethod.bank} · 29 سبتمبر 2026`)).toBeTruthy();
});

test('no package: says so, no payment action, no payments list', async () => {
  serve(balanceOf());
  await renderWithQuery(<BalanceCard studentId="s1" />);
  expect(await screen.findByText(t.subscriptions.empty)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.payments.mobile.record })).toBeNull();
  expect(screen.queryByText(t.payments.title)).toBeNull();
});

test('the balance cannot be read (and nothing is cached): no card at all', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(404)));
  const { client } = await renderWithQuery(<BalanceCard studentId="s1" />);
  await waitFor(() =>
    expect(client.getQueryState(['students', 's1', 'balance'])?.status).toBe('error'),
  );
  expect(screen.queryByText(t.subscriptions.balance)).toBeNull();
});

test('no current package but a stopped one that owes: named in words, no amount', async () => {
  const cancelled = { status: 'cancelled', cancel_kind: 'stopped' } as const;
  const stopped = subscription({ ...cancelled, stop_owed_amount: 100, paid: 50 });
  serve({ ...balanceOf(stopped), current: null });
  await renderWithQuery(<BalanceCard studentId="s1" />);
  const line = t.subscriptions.olderOwes.replace('{package}', packageFrom(stopped));
  expect(await screen.findByText(line)).toBeTruthy();
  expect(screen.queryByText(t.subscriptions.empty)).toBeNull();
  expect(screen.queryByText(/100|50/)).toBeNull();
});

test('a stopped one that owes nothing: no package, as before', async () => {
  const cancelled = { status: 'cancelled', cancel_kind: 'stopped' } as const;
  const stopped = subscription({ ...cancelled, stop_owed_amount: 50, paid: 50 });
  serve({ ...balanceOf(stopped), current: null });
  await renderWithQuery(<BalanceCard studentId="s1" />);
  expect(await screen.findByText(t.subscriptions.empty)).toBeTruthy();
});
