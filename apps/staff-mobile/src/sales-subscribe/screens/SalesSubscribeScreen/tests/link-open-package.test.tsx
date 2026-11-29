import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { dayLabel } from '@/calendar';
import { renderWithQuery } from '@/test/query';
import { familyOf, kid, openSub, salesQuote, SUB } from '@/sales-subscribe/testing/fixtures';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (mockPath: string) => mockApiFetch(mockPath),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: () => true,
    replace: jest.fn(),
    push: (h: unknown) => mockPush(h),
  },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const o = t.openPackage;
const LINKS = '/sales/payment-links';
const posted = (path: string) => mockApiSend.mock.calls.filter((c: unknown[]) => c[1] === path);
const failing = (error: ApiError) =>
  mockApiSend.mockImplementation(async (_m: string, path: string) => {
    if (path === `${LINKS}/quote`) return linkQuote();
    if (path === `${LINKS}/for-package`) return paymentLink({ subscription_id: SUB });
    if (path === LINKS) throw error;
    return salesQuote;
  });

/** The online method picked and the create-link button pressed: the create call fails with `error`. */
async function createFailing(error: ApiError) {
  failing(error);
  await renderWithQuery(<SalesSubscribeScreen />);
  await fireEvent.press(await screen.findByRole('radio', { name: t.salesMoney.payOnline }));
  await fireEvent.press(
    await screen.findByRole('button', { name: t.paymentLinks.create, disabled: false }),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(async (path: string) =>
    path === '/stripe/feature' ? { stripe: true } : familyOf(kid({ open: [openSub()] })),
  );
});

test('duplicate_open_package: «already open», open it, link for it, cancel it', async () => {
  await createFailing(new ApiError(409, { code: 'duplicate_open_package', id: SUB }));
  expect(await screen.findByText(o.duplicate)).toBeTruthy();
  expect(screen.getByRole('button', { name: o.open })).toBeTruthy();
  expect(screen.getByRole('button', { name: o.cancelUnpaid })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.paymentLinks.forPackage }));
  await waitFor(() => expect(posted(`${LINKS}/for-package`)).toHaveLength(1));
  expect(posted(`${LINKS}/for-package`)[0]?.[2]).toMatchObject({ subscriptionId: SUB });
  expect(await screen.findByRole('button', { name: t.paymentLinks.copy })).toBeTruthy();
});

test('duplicate_open_package: a refused link for it says why', async () => {
  await createFailing(new ApiError(409, { code: 'duplicate_open_package', id: SUB }));
  mockApiSend.mockImplementation(async (_m: string, path: string) => {
    if (path === `${LINKS}/for-package`) throw new ApiError(409, { code: 'open_link_exists' });
    throw new ApiError(409, { code: 'duplicate_open_package', id: SUB });
  });
  await fireEvent.press(await screen.findByRole('button', { name: t.paymentLinks.forPackage }));
  expect(await screen.findByText(t.paymentLinks.error.open_link_exists)).toBeTruthy();
});

test('renewal_overlaps_current: its words, «start from» sets the day, cancel is offered', async () => {
  const error = new ApiError(400, {
    code: 'renewal_overlaps_current',
    from: '2026-12-10',
    id: SUB,
    status: 'unpaid',
    until: '2026-12-09',
  });
  await createFailing(error);
  const words = o.overlapUnpaid
    .replace('{until}', dayLabel('2026-12-09'))
    .replace('{from}', dayLabel('2026-12-10'));
  expect(await screen.findByText(words)).toBeTruthy();
  expect(screen.getByRole('button', { name: o.cancelUnpaid })).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: o.startFrom.replace('{from}', dayLabel('2026-12-10')) }),
  );
  failing(error);
  await fireEvent.press(screen.getByRole('button', { name: t.paymentLinks.create }));
  await waitFor(() => expect(posted(LINKS)).toHaveLength(2));
  expect(posted(LINKS)[1]?.[2]).toMatchObject({ startsOn: '2026-12-10' });
});

test('any other link failure keeps its single line of text', async () => {
  await createFailing(new ApiError(400, { code: 'discount_not_allowed' }));
  expect(await screen.findByText(t.paymentLinks.error.discount_not_allowed)).toBeTruthy();
  expect(screen.queryByRole('button', { name: o.open })).toBeNull();
});
