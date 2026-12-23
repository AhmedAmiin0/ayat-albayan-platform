import { screen, waitFor } from '@testing-library/react-native';
import { ltr, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { PackagePayLink } from '@/sales-subscribe/PackagePayLink';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { unpaidSub } from './fixtures';

// The quote never lists a package whose link is open, so without this the button just vanishes.

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const LINKS = '/sales/payment-links';
const made = paymentLink({ subscription_id: unpaidSub().id });
const other = paymentLink({ id: 'l-2', url: 'https://app.example.test/pay/tok-2' });
const show = async (links: object[]) => {
  mockApi.onRead(({ path }) => (path === LINKS ? links : { stripe: true }));
  const data = { student: { id: 's1' }, subscriptions: [unpaidSub()] };
  await renderWithQuery(
    <PackagePayLink data={data} phone="+201001112223" mine />,
    createTestQueryClient(),
  );
  await waitFor(() => expect(mockApi.reads().map((r) => r.path)).toContain(LINKS));
};

beforeEach(() => {
  mockApi.reset();
  mockApi.onWrite(() => linkQuote({ open_packages: [] }));
});

test('a link still open for the package shows again, with nothing to create', async () => {
  await show([other, made]);
  expect(await screen.findByText(ltr(made.url))).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.paymentLinks.forPackage })).toBeNull();
});

test.each(['paid', 'expired', 'cancelled'] as const)('a %s link is not shown', async (status) => {
  await show([{ ...made, status }]);
  expect(screen.queryByText(ltr(made.url))).toBeNull();
});
