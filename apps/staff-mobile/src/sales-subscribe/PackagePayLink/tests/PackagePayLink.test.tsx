import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { PackagePayLink } from '@/sales-subscribe/PackagePayLink';
import { unpaidSub } from './fixtures';

const mockFlag = { on: true };
jest.mock('@/sales-subscribe/payment-link/flag', () => ({
  get STRIPE_FEATURE() {
    return mockFlag.on;
  },
}));
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (...mockArgs: unknown[]) => mockApiFetch(...mockArgs),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const CREATE = '/sales/payment-links';
const STUDENT = '5a000000-0000-4000-8000-000000000001';
const open = (over: object = {}) => ({
  id: unpaidSub().id,
  package: '8' as const,
  duration: 45 as const,
  lessons_total: 8,
  starts_on: '2026-10-01',
  price: 180,
  currency: 'SAR',
  ...over,
});
const label = t.paymentLinks.forPackage;
const made = paymentLink({ subscription_id: unpaidSub().id });
const created = () =>
  mockApiSend.mock.calls.filter((c: unknown[]) => c[1] === CREATE) as [string, string, unknown][];
/** The quote lists the open packages until a link is made: its package then leaves the list. */
const quotes = (packages: object[]) =>
  mockApiSend.mockImplementation(async (_m: string, path: string) => {
    if (path !== `${CREATE}/quote`) return made;
    return linkQuote({ open_packages: (created().length > 0 ? [] : packages) as never });
  });
const failing = (error: ApiError, times = Infinity) => {
  let left = times;
  mockApiSend.mockImplementation(async (_m: string, path: string) => {
    if (path === `${CREATE}/quote`) return linkQuote({ open_packages: [open()] });
    if (left-- > 0) throw error;
    return made;
  });
};
const show = (subscriptions = [unpaidSub()], mine = true) =>
  renderWithQuery(
    <PackagePayLink
      data={{ student: { id: STUDENT }, subscriptions }}
      phone="+201001112223"
      mine={mine}
    />,
    createTestQueryClient(),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockFlag.on = true;
  mockApiFetch.mockResolvedValue({ stripe: true });
  quotes([open()]);
});

test('an unpaid package: the card-link action with its note', async () => {
  await show();
  expect(await screen.findByRole('button', { name: label })).toBeTruthy();
  expect(screen.getByText(t.paymentLinks.forPackageNote)).toBeTruthy();
});

test.each([
  ['an active package', [unpaidSub({ status: 'active' })]],
  ['a cancelled package', [unpaidSub({ status: 'cancelled' })]],
  [
    'a part-paid package',
    [unpaidSub({ part_paid: { paid: 50, price: 100, due: 50, currency: 'SAR' } })],
  ],
  ['no package', []],
])('%s: no card-link action', async (_name, subs) => {
  await show(subs);
  await waitFor(() => expect(mockApiFetch).toHaveBeenCalled());
  expect(screen.queryByRole('button', { name: label })).toBeNull();
});

test('a student that is not hers: no card-link action', async () => {
  await show([unpaidSub()], false);
  await waitFor(() => expect(mockApiFetch).toHaveBeenCalled());
  expect(screen.queryByRole('button', { name: label })).toBeNull();
});

test('the Stripe flag off: nothing shows and nothing is asked', async () => {
  mockFlag.on = false;
  await show();
  expect(screen.queryByRole('button', { name: label })).toBeNull();
  expect(mockApiFetch).not.toHaveBeenCalled();
});

test('the tap posts the package once; the link stays after the quote drops it', async () => {
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  expect(await screen.findByRole('button', { name: t.paymentLinks.copy })).toBeTruthy();
  const [method, path, body] = created()[0] ?? [];
  expect([method, path]).toEqual(['POST', CREATE]);
  expect(body).toMatchObject({
    subscriptionId: unpaidSub().id,
    studentId: STUDENT,
    amount: 180,
    currency: 'SAR',
    clientRequestId: expect.any(String),
  });
  expect(screen.queryByRole('button', { name: label })).toBeNull();
});

test('a retry after a failure sends the same key', async () => {
  failing(new ApiError(500), 1);
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  expect(await screen.findByText(t.paymentLinks.error.generic)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: label }));
  await waitFor(() => expect(created()).toHaveLength(2));
  const [first, again] = created().map((c: unknown[]) => c[2] as { clientRequestId: string });
  expect(again?.clientRequestId).toBe(first?.clientRequestId);
});

test.each([
  [404, 'subscription_not_found'],
  [409, 'package_not_unpaid'],
  [409, 'has_payments'],
  [409, 'link_already_open'],
  [400, 'currency_not_supported'],
] as const)('%s %s: its own Arabic text', async (status, code) => {
  failing(new ApiError(status, { code, currency: 'EGP' }));
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  const text = t.paymentLinks.error[code].replace('{currency}', 'EGP');
  expect(await screen.findByText(text)).toBeTruthy();
});

test("a package a link cannot pay (not in the quote's open packages): no card-link action", async () => {
  quotes([]);
  await show();
  await waitFor(() => expect(mockApiSend).toHaveBeenCalled());
  expect(screen.queryByRole('button', { name: label })).toBeNull();
});
