import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { PackagePayLink } from '@/sales/sales/student/PackagePayLink';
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

const FOR_PACKAGE = '/sales/payment-links/for-package';
const label = t.paymentLinks.forPackage;
const show = (subscriptions = [unpaidSub()], mine = true) =>
  renderWithQuery(
    <PackagePayLink subscriptions={subscriptions} phone="+201001112223" mine={mine} />,
    createTestQueryClient(),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockFlag.on = true;
  mockApiFetch.mockResolvedValue({ stripe: true });
  mockApiSend.mockResolvedValue(paymentLink({ subscription_id: unpaidSub().id }));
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

test('the tap posts the package id with one key, then the created link shows', async () => {
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  expect(await screen.findByRole('button', { name: t.paymentLinks.copy })).toBeTruthy();
  const [method, path, body] = mockApiSend.mock.calls[0] ?? [];
  expect([method, path]).toEqual(['POST', FOR_PACKAGE]);
  expect(body).toEqual({ subscriptionId: unpaidSub().id, clientRequestId: expect.any(String) });
  expect(screen.queryByRole('button', { name: label })).toBeNull();
});

test('a retry after a failure sends the same key', async () => {
  mockApiSend.mockRejectedValueOnce(new ApiError(500));
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  expect(await screen.findByText(t.paymentLinks.error.generic)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: label }));
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(2));
  const [first, again] = mockApiSend.mock.calls.map(
    (c: unknown[]) => c[2] as { clientRequestId: string },
  );
  expect(again?.clientRequestId).toBe(first?.clientRequestId);
});

test.each([
  [409, 'not_unpaid'],
  [409, 'already_paid'],
  [409, 'subscription_cancelled'],
  [409, 'open_link_exists'],
  [403, 'not_your_student'],
  [400, 'currency_not_supported'],
] as const)('%s %s: its own Arabic text', async (status, code) => {
  mockApiSend.mockRejectedValue(new ApiError(status, { code, currency: 'EGP' }));
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  const text = t.paymentLinks.error[code].replace('{currency}', 'EGP');
  expect(await screen.findByText(text)).toBeTruthy();
});
