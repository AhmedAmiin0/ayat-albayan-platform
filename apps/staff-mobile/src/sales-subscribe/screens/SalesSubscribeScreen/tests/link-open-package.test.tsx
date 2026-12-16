import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { addCalendarDays, RIYADH_TZ } from '@ab/time';
import { dayLabel } from '@/calendar';
import { localDate } from '@/today';
import { currentServerNow } from '@ab/client-core';
import { renderWithQuery } from '@/test/query';
import { familyOf, kid, openSub, salesQuote, SUB } from '@/sales-subscribe/testing/fixtures';
import { linkQuote } from '@/sales-subscribe/testing/link-fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

jest.mock('@/sales-subscribe/payment-link/flag', () => ({ STRIPE_FEATURE: true }));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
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
const posted = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === path);
const failing = (error: ApiError) =>
  mockApi.onWrite(async ({ method: _m, path }) => {
    if (path === `${LINKS}/quote`) return linkQuote();
    if (path === LINKS) throw error;
    return salesQuote;
  });

/** Online method picked, create-link pressed: the create call fails with `error`. */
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
  mockApi.clear();
  mockApi.answer('GET', '/sales/subscriptions/teachers', []);
  mockApi.onRead(async ({ path }) =>
    path === '/stripe/feature' ? { stripe: true } : familyOf(kid({ open: [openSub()] })),
  );
});

const TODAY = localDate(currentServerNow(), RIYADH_TZ);
const FROM = addCalendarDays(TODAY, 1);

test('duplicate_open_package: «already open», open it or cancel it; no second link button', async () => {
  await createFailing(new ApiError(409, { code: 'duplicate_open_package', id: SUB }));
  expect(await screen.findByText(o.duplicate)).toBeTruthy();
  expect(screen.getByRole('button', { name: o.open })).toBeTruthy();
  expect(screen.getByRole('button', { name: o.cancelUnpaid })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.paymentLinks.forPackage })).toBeNull();
});

test('renewal_overlaps_current: its words, «start from» sets the day, cancel is offered', async () => {
  const error = new ApiError(400, {
    code: 'renewal_overlaps_current',
    from: FROM,
    id: SUB,
    status: 'unpaid',
    until: TODAY,
  });
  await createFailing(error);
  const words = o.overlapUnpaid
    .replace('{until}', dayLabel(TODAY))
    .replace('{from}', dayLabel(FROM));
  expect(await screen.findByText(words)).toBeTruthy();
  expect(screen.getByRole('button', { name: o.cancelUnpaid })).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: o.startFrom.replace('{from}', dayLabel(FROM)) }),
  );
  failing(error);
  await fireEvent.press(screen.getByRole('button', { name: t.paymentLinks.create }));
  await waitFor(() => expect(posted(LINKS)).toHaveLength(2));
  expect(posted(LINKS)[1]?.[2]).toMatchObject({ startsOn: FROM });
});

test('any other link failure keeps its single line of text', async () => {
  await createFailing(new ApiError(400, { code: 'discount_not_allowed' }));
  expect(await screen.findByText(t.paymentLinks.error.discount_not_allowed)).toBeTruthy();
  expect(screen.queryByRole('button', { name: o.open })).toBeNull();
});
