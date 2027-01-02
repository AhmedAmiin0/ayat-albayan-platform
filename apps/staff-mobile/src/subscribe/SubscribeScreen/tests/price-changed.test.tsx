import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, money, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { balance, CHILD, profile, quote, savedFor } from '@/subscribe/fixtures';
import { SubscribeScreen } from '@/subscribe/SubscribeScreen/SubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ studentId: '44444444-4444-4444-8444-444444444444' }),
}));

const raised = { ...quote, price: 200, total: 200, afterDiscount: 200 };
const posts = () => mockApi.writes().filter((w) => w.path === '/subscriptions');
const save = async () =>
  fireEvent.press(
    await screen.findByRole('button', { name: t.inbox.subscription.make, disabled: false }),
  );

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-10-02T09:00:00Z'), advanceTimers: true });
  mockApi.clear();
  mockApi.onRead(async ({ path }) => (path.endsWith('/balance') ? balance(null) : profile));
});
afterEach(() => jest.useRealTimers());

test('the save carries the price the user saw as expectedPrice', async () => {
  mockApi.onWrite(async ({ path, body }) =>
    path === '/subscriptions/quote' ? quote : savedFor(body),
  );
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  await waitFor(() => expect(posts()).toHaveLength(1));
  expect(posts()[0]?.body).toMatchObject({ studentId: CHILD, expectedPrice: 180 });
});

test('409 price_changed: the new price is shown, nothing is saved, a second tap sends it', async () => {
  mockApi.onWrite(async ({ path, body }) => {
    if (path === '/subscriptions/quote') return quote;
    if (posts().length === 1) throw new ApiError(409, { code: 'price_changed', quote: raised });
    return savedFor(body);
  });
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  const words = t.subscriptions.mobile.priceChanged.replace('{price}', money(200, 'SAR'));
  expect(await screen.findByText(words)).toBeTruthy();
  expect(screen.getByText(money(200, 'SAR'))).toBeTruthy();
  expect(screen.queryByText(t.subscriptions.saved)).toBeNull();
  await save();
  expect(await screen.findByText(t.subscriptions.saved)).toBeTruthy();
  expect(posts()[1]?.body).toMatchObject({ expectedPrice: 200 });
});

test('another 409 keeps its own words, not the price change', async () => {
  mockApi.onWrite(async ({ path }) => {
    if (path === '/subscriptions/quote') return quote;
    throw new ApiError(409, { code: 'price_changed' });
  });
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  await waitFor(() => expect(posts()).toHaveLength(1));
  const changed = t.subscriptions.mobile.priceChanged.split('{price}')[0] ?? '';
  expect(screen.queryByText(new RegExp(changed))).toBeNull();
});
