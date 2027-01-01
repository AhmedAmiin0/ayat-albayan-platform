import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { balanceOf, OLD_SUB_ID, SUB_ID, subscription } from '@/payments/fixtures';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { profile } from '@/students/shared/test-data';
import { renderWithQuery } from '@/test/query';
import { AdminStudentPage } from './AdminStudentPage';

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (href: unknown) => mockPush(href), back: jest.fn(), canDismiss: () => true },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

const LINKS = '/sales/payment-links';
const label = t.paymentLinks.forPackage;
const newest = subscription();
const older = subscription({ id: OLD_SUB_ID, starts_on: '2026-08-01' });
const open = {
  id: SUB_ID,
  package: newest.package,
  duration: newest.duration,
  lessons_total: newest.lessons_total,
  starts_on: newest.starts_on,
  price: newest.price,
  currency: newest.currency,
};
const createdBodies = () =>
  mockApi
    .writes()
    .filter((r) => r.path === LINKS)
    .map((r) => r.body);

/** The admin's reads of the file; everything else is a 404, as for a student without it. */
function serve(...packages: (typeof newest)[]) {
  const answers: Record<string, unknown> = {
    '/students/s1': profile,
    '/students/s1/balance': balanceOf(...packages),
    '/stripe/feature': { stripe: true },
    [LINKS]: [],
  };
  mockApi.onRead(async ({ path }) => {
    if (path in answers) return answers[path];
    throw new ApiError(404);
  });
}

beforeEach(() => {
  mockApi.reset();
  mockPush.mockReset();
  mockApi.onWrite(({ path }) =>
    path === LINKS
      ? paymentLink({ subscription_id: SUB_ID })
      : linkQuote({ open_packages: [open] }),
  );
});

test('an unpaid package: the admin makes its card link and opens the family’s chat', async () => {
  serve(older, newest);
  await renderWithQuery(<AdminStudentPage />);
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  await fireEvent.press(await screen.findByRole('button', { name: t.paymentLinks.sendInChat }));
  expect(createdBodies()).toEqual([
    expect.objectContaining({ studentId: 's1', subscriptionId: SUB_ID, amount: newest.price }),
  ]);
  expect(mockPush).toHaveBeenLastCalledWith(
    expect.stringContaining(encodeURIComponent(profile.guardian.phone_e164)),
  );
});

test.each([
  ['a paid package', subscription({ status: 'active', paid: newest.price })],
  ['a part-paid package', subscription({ paid: 5 })],
])('%s: no card link', async (_name, pkg) => {
  serve(pkg);
  await renderWithQuery(<AdminStudentPage />);
  expect(await screen.findByText(t.subscriptions.balance)).toBeTruthy();
  await waitFor(() =>
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/stripe/feature' }),
  );
  expect(screen.queryByRole('button', { name: label })).toBeNull();
});
