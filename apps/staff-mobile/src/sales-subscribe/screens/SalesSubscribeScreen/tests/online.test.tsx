import { DEFAULT_RENEWAL_PRICING } from '@ab/money';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { salesKeys } from '@/core/lib/keys';
import { linkMessage, referenceLine } from '@/sales-subscribe/payment-link/link-text';
import { familyOf, KID, kid, PHONE, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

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
const mockBack = jest.fn();
const mockParams: { current: Record<string, string> } = { current: {} };
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams.current,
}));
const mockWindow = { open: true };
const mockSetText = jest.fn();
jest.mock('@/inbox', () => ({
  ...jest.requireActual('@/inbox'),
  chatMaySend: () => mockWindow.open,
  appendComposerText: (...mockArgs: unknown[]) => mockSetText(...mockArgs),
}));

const pl = t.paymentLinks;
const TEACHER = '7a000000-0000-4000-8000-000000000001';
const created = () =>
  mockApiSend.mock.calls.find((c: unknown[]) => c[1] === '/sales/payment-links')?.[2] as
    | Record<string, unknown>
    | undefined;
const serve = (child = kid({ teacher_id: TEACHER })) =>
  mockApiFetch.mockImplementation(async (path: string) =>
    path === '/stripe/feature'
      ? { stripe: true }
      : path === '/sales/subscriptions/teachers'
        ? [{ id: TEACHER, name: 'أبرار' }]
        : familyOf(child),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockWindow.open = true;
  mockParams.current = { phone: PHONE };
  serve();
  mockApiSend.mockImplementation(async (_m: string, path: string) =>
    path === '/sales/payment-links/quote'
      ? linkQuote()
      : path === '/sales/subscriptions/quote'
        ? salesQuote
        : paymentLink(),
  );
});

async function createLink(amount?: string, client = createTestQueryClient()) {
  await renderWithQuery(<SalesSubscribeScreen />, client);
  await fireEvent.press(await screen.findByRole('radio', { name: t.salesMoney.payOnline }));
  expect(await screen.findByText(referenceLine(180, 'SAR'))).toBeTruthy();
  // With the custom amount off, the link carries the calculator price.
  if (amount) {
    await fireEvent.press(screen.getByRole('checkbox', { name: pl.customAmount }));
    const field = screen.getByLabelText(new RegExp(pl.agreedAmount.split(' (')[0] ?? ''));
    expect(field.props.value).toBe('180');
    await fireEvent.changeText(field, amount);
  }
  await fireEvent.press(await screen.findByRole('button', { name: pl.create, disabled: false }));
}

test('the reference is the calculator price; the link carries the form’s student, package, day and teacher, never the phone', async () => {
  await createLink('170');
  await waitFor(() =>
    expect(created()).toMatchObject({
      studentId: KID,
      amount: 170,
      currency: 'SAR',
      pricing: { tier: 'standard' },
      teacherId: TEACHER,
    }),
  );
  expect(created()?.['startsOn']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(created()).toHaveProperty('clientRequestId');
  expect(created()).not.toHaveProperty('phone');
  expect(mockApiSend.mock.calls.some((c: unknown[]) => c[1] === '/sales/subscriptions')).toBe(
    false,
  );
  expect(await screen.findByText(new RegExp(ltr('170')))).toBeTruthy();
  expect(screen.getByText(ltr(paymentLink().url))).toBeTruthy();
});

test('a child due for a renewal: no kind is sent, the API derives it from her priced packages', async () => {
  serve(kid({ status: 'active', renew_due: true }));
  await createLink();
  await waitFor(() => expect(created()).toMatchObject({ studentId: KID }));
  expect(created()).not.toHaveProperty('kind');
});

test('a renewal without a chosen length: no link is priced or made until one is', async () => {
  const renewal = { ...DEFAULT_RENEWAL_PRICING, duration: null };
  serve(kid({ status: 'expired', renew_due: true, renewal }));
  mockParams.current = { phone: PHONE, studentId: KID, renew: '1' };
  await renderWithQuery(<SalesSubscribeScreen />);
  await fireEvent.press(await screen.findByRole('radio', { name: t.salesMoney.payOnline }));
  expect(screen.getByRole('button', { name: pl.create, disabled: true })).toBeTruthy();
  expect(mockApiSend).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('radio', { name: t.pricing.durations['60'] }));
  expect(await screen.findByRole('button', { name: pl.create, disabled: false })).toBeTruthy();
});

test('below the admin minimum: refused before posting', async () => {
  await createLink('100');
  expect(await screen.findByText(pl.error.discount_too_large)).toBeTruthy();
  expect(created()).toBeUndefined();
});

test('the link made: the family refetches (its unpaid package); «إرسال في المحادثة» fills the box and goes back', async () => {
  const client = createTestQueryClient();
  const refetch = jest.spyOn(client, 'invalidateQueries');
  await createLink(undefined, client);
  await fireEvent.press(await screen.findByRole('button', { name: pl.sendInChat }));
  expect(refetch).toHaveBeenCalledWith({
    queryKey: salesKeys.family(PHONE),
    refetchType: 'all',
  });
  expect(mockSetText).toHaveBeenCalledWith(PHONE, linkMessage(paymentLink()));
  expect(mockBack).toHaveBeenCalled();
  expect(mockApiSend.mock.calls.some((c: unknown[]) => String(c[1]).startsWith('/threads'))).toBe(
    false,
  );
});

test('no text can go in this chat (chatMaySend no): the box’s closed note, the box untouched', async () => {
  mockWindow.open = false;
  await createLink();
  await fireEvent.press(await screen.findByRole('button', { name: pl.sendInChat, disabled: true }));
  expect(screen.getByText(t.inbox.sessionClosed)).toBeTruthy();
  expect(mockSetText).not.toHaveBeenCalled();
  expect(mockBack).not.toHaveBeenCalled();
});
