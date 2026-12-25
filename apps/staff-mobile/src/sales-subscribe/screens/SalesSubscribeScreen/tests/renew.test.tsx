import { parseResponse } from '@ab/client-core';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { familyOf, KID, KID2, kid, PHONE, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall({ parse: parseResponse });
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockParams: { current: Record<string, string> } = { current: {} };
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams.current,
}));

const p = t.pricing;
const PREMIUM = { pkg: 'premium', count: 10, duration: 60, discount: 10, country: 'AE' } as const;
const CUSTOM = { pkg: 'custom', count: 14, duration: 30, discount: 5, country: '' } as const;
const lastQuote = () =>
  mockApiSend.mock.calls
    .filter((c: unknown[]) => c[1] === '/sales/subscriptions/quote')
    .at(-1)?.[2];

beforeEach(() => {
  jest.clearAllMocks();
  mockApiSend.mockResolvedValue(salesQuote);
  mockApiFetch.mockResolvedValue(
    familyOf(
      kid({ status: 'expired', renew_due: true, renewal: PREMIUM }),
      kid({ id: KID2, name: 'سلمى', status: 'active', renew_due: true, renewal: CUSTOM }),
    ),
  );
});

test('«جدّد الاشتراك»: titled as a renewal, the form prefilled from her last package, still editable', async () => {
  mockParams.current = { phone: PHONE, studentId: KID, renew: '1' };
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByRole('header', { name: t.students.renew })).toBeTruthy();
  // The title shows before the family loads: wait for the form itself.
  expect(
    await screen.findByRole('radio', { name: p.packages.premium.sessions, checked: true }),
  ).toBeTruthy();
  expect(screen.getByRole('radio', { name: p.discounts['10'], checked: true })).toBeTruthy();
  await waitFor(() =>
    expect(lastQuote()).toEqual({
      studentId: KID,
      pricing: { tier: 'premium', duration: 60, discount: 10, country: 'AE' },
    }),
  );
  await fireEvent.press(screen.getByRole('radio', { name: p.discounts['0'] }));
  await waitFor(() => expect(lastQuote()).toMatchObject({ pricing: { discount: 0 } }));
});

test('another child picked on a renewal: the form follows that child’s last package', async () => {
  mockParams.current = { phone: PHONE, studentId: KID, renew: '1' };
  await renderWithQuery(<SalesSubscribeScreen />);
  await fireEvent.press(await screen.findByRole('radio', { name: /سلمى/ }));
  await waitFor(() =>
    expect(lastQuote()).toEqual({
      studentId: KID2,
      pricing: { count: 14, duration: 30, discount: 5 },
    }),
  );
});

test('«اشتراك جديد» (no renew): the empty calculator, whatever her last package was', async () => {
  mockParams.current = { phone: PHONE, studentId: KID };
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByRole('header', { name: t.salesMoney.newSubscription })).toBeTruthy();
  await waitFor(() =>
    expect(lastQuote()).toEqual({
      studentId: KID,
      pricing: { tier: 'standard', duration: 45, discount: 0 },
    }),
  );
});

test('the one «جدّد الاشتراك» with several children (no studentId): all hers listed; only the due one is prefilled and titled a renewal', async () => {
  mockApiFetch.mockResolvedValue(
    familyOf(
      kid({ status: 'expired', renew_due: true, renewal: PREMIUM }),
      kid({ id: KID2, name: 'سلمى', status: 'active', renewal: CUSTOM }),
    ),
  );
  mockParams.current = { phone: PHONE, renew: '1' };
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByRole('header', { name: t.students.renew })).toBeTruthy();
  await fireEvent.press(await screen.findByRole('radio', { name: /ريم/ }));
  await waitFor(() =>
    expect(lastQuote()).toEqual({
      studentId: KID,
      pricing: { tier: 'premium', duration: 60, discount: 10, country: 'AE' },
    }),
  );
  expect(screen.getByRole('header', { name: t.students.renew })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: /سلمى/ }));
  await waitFor(() =>
    expect(lastQuote()).toEqual({
      studentId: KID2,
      pricing: { tier: 'standard', duration: 45, discount: 0 },
    }),
  );
  // A sibling not due gets a new package: the title says so.
  expect(screen.getByRole('header', { name: t.salesMoney.newSubscription })).toBeTruthy();
});

test('a last package of 40 minutes: no length chosen, no price asked and saving closed until one is', async () => {
  const open = { ...PREMIUM, duration: null };
  mockApiFetch.mockResolvedValue(
    familyOf(kid({ status: 'expired', renew_due: true, renewal: open })),
  );
  mockParams.current = { phone: PHONE, studentId: KID, renew: '1' };
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByText(p.durationOpen)).toBeTruthy();
  const save = { name: t.salesMoney.saveSubscription };
  expect(screen.getByRole('button', { ...save, disabled: true })).toBeTruthy();
  expect(lastQuote()).toBeUndefined();
  await fireEvent.press(screen.getByRole('radio', { name: p.durations['60'] }));
  await waitFor(() =>
    expect(lastQuote()).toMatchObject({ pricing: { tier: 'premium', duration: 60 } }),
  );
  expect(await screen.findByRole('button', { ...save, disabled: false })).toBeTruthy();
});
