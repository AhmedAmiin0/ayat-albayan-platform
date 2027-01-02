import { parseResponse } from '@ab/client-core';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { familyOf, kid, salesQuote, soldSub } from '@/sales-subscribe/testing/fixtures';
import { linkQuote } from '@/sales-subscribe/testing/link-fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall({ parse: parseResponse });
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: () => true,
    replace: (h: unknown) => mockReplace(h),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const m = t.salesMoney;
const posted = (path: string) => mockApiSend.mock.calls.filter((c: unknown[]) => c[1] === path);
const serve = (child = kid()) =>
  mockApiFetch.mockImplementation(async (path: string) =>
    path === '/stripe/feature' ? { stripe: true } : familyOf(child),
  );

beforeEach(() => {
  jest.clearAllMocks();
  serve();
  mockApiSend.mockImplementation(async (_m: string, path: string, body: unknown) =>
    path === '/sales/payment-links/quote'
      ? linkQuote()
      : path === '/sales/subscriptions/quote'
        ? salesQuote
        : soldSub(body),
  );
});

test('her own child: two methods, «تحويل بنكي» first and picked; saving is today’s package, then its weekly days', async () => {
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(
    await screen.findByRole('radio', { name: t.enums.paymentMethod.bank, checked: true }),
  ).toBeTruthy();
  expect(await screen.findByRole('radio', { name: m.payOnline, checked: false })).toBeTruthy();
  expect(screen.getByText(t.payments.method)).toBeTruthy();
  await fireEvent.press(
    await screen.findByRole('button', { name: m.saveSubscription, disabled: false }),
  );
  await waitFor(() => expect(posted('/sales/subscriptions')).toHaveLength(1));
  expect(posted('/sales/payment-links')).toHaveLength(0);
  expect(mockReplace).toHaveBeenCalledWith(
    expect.objectContaining({ pathname: expect.stringContaining('/inbox/sales-course') }),
  );
});

test('«دفع إلكتروني»: the amount to transfer gives way to the reference and «مبلغ مخصص»; the button makes the link', async () => {
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByText(m.price)).toBeTruthy();
  // Bank transfer has its own custom amount on the package price, off by default.
  expect(
    screen.getByRole('checkbox', { name: t.paymentLinks.customAmount, checked: false }),
  ).toBeTruthy();
  await fireEvent.press(await screen.findByRole('radio', { name: m.payOnline }));
  await fireEvent.press(await screen.findByRole('checkbox', { name: t.paymentLinks.customAmount }));
  expect(
    await screen.findByLabelText(new RegExp(t.paymentLinks.agreedAmount.split(' (')[0] ?? '')),
  ).toBeTruthy();
  expect(screen.queryByText(m.price)).toBeNull();
  expect(screen.getByRole('button', { name: t.paymentLinks.create })).toBeTruthy();
  expect(screen.queryByRole('button', { name: m.saveSubscription })).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.bank }));
  expect(await screen.findByText(m.price)).toBeTruthy();
});

test('online picked while the package is saved: it is saving, and no link is made beside it', async () => {
  await renderWithQuery(<SalesSubscribeScreen />);
  const online = await screen.findByRole('radio', { name: m.payOnline });
  const save = { name: m.saveSubscription, disabled: false };
  const button = await screen.findByRole('button', save);
  mockApiSend.mockImplementation((_m: string, path: string) =>
    path === '/sales/payment-links/quote' ? linkQuote() : new Promise(() => undefined),
  );
  await fireEvent.press(button);
  await fireEvent.press(online);
  await waitFor(() => expect(posted('/sales/payment-links/quote')).toHaveLength(1));
  const saving = await screen.findByRole('button', { name: m.saving });
  expect(saving).toBeDisabled();
  await fireEvent.press(saving);
  expect(posted('/sales/payment-links')).toHaveLength(0);
});

test('a child listed through sales.renew_any (mine: false): bank transfer only, no method to pick', async () => {
  serve(kid({ mine: false }));
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByRole('button', { name: m.saveSubscription })).toBeTruthy();
  await waitFor(() => expect(mockApiFetch).toHaveBeenCalledWith('/stripe/feature'));
  expect(screen.queryByText(t.payments.method)).toBeNull();
  expect(screen.queryByRole('radio', { name: m.payOnline })).toBeNull();
});

test('the server without Stripe (404): no method to pick', async () => {
  mockApiFetch.mockImplementation(async (path: string) => {
    if (path === '/stripe/feature') throw new ApiError(404, { code: 'not_found' });
    return familyOf(kid());
  });
  await renderWithQuery(<SalesSubscribeScreen />);
  expect(await screen.findByRole('button', { name: m.saveSubscription })).toBeTruthy();
  await waitFor(() => expect(mockApiFetch).toHaveBeenCalledWith('/stripe/feature'));
  expect(screen.queryByText(t.payments.method)).toBeNull();
});
