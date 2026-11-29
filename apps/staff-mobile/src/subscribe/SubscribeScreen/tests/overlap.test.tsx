import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, ApiError, money } from '@ab/mobile-kit';
import { dayLabel } from '@/calendar';
import { renderWithQuery } from '@/test/query';
import { balance, profile, quote, saved } from '@/subscribe/fixtures';
import { SubscribeScreen } from '@/subscribe/SubscribeScreen/SubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(({ method, path, body }) => mockApiSend(method, path, body));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (mockPath: string) => mockApiFetch(mockPath),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
  call: (request: unknown) => mockApi.call(request),
}));
const mockParams = jest.fn((): Record<string, string> => ({ studentId: profile.id }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockParams(),
}));
const o = t.openPackage;
const ID = '5b000000-0000-4000-8000-000000000001';
const posts = () => mockApiSend.mock.calls.filter((c: unknown[]) => c[1] === '/subscriptions');
const save = async () =>
  fireEvent.press(await screen.findByRole('button', { name: t.inbox.subscription.make, disabled: false }));
const failOnce = (error: ApiError) => {
  mockApiSend.mockImplementation(async (_m: string, path: string) => {
    if (path === '/subscriptions/quote') return quote;
    if (path !== '/subscriptions') return { id: ID, status: 'cancelled', cancelled_lessons: 8 };
    if (posts().length === 1) throw error;
    return saved('s-1');
  });
};
const overlap = (extra: Record<string, unknown>) =>
  new ApiError(400, { code: 'renewal_overlaps_current', from: '2026-12-10', ...extra });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-10-02T09:00:00Z'), advanceTimers: true });
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(async (path: string) => {
    if (path.startsWith('/sales/packages/')) return { subscriptionId: ID, block: null, lessons: 8 };
    return path.endsWith('/balance') ? balance(null) : profile;
  });
});
afterEach(() => jest.useRealTimers());

test('an unpaid package in the way: its words; «start from» sets the day and sends nothing', async () => {
  failOnce(overlap({ id: ID, status: 'unpaid', until: '2026-12-09' }));
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  const words = o.overlapUnpaid.replace('{until}', dayLabel('2026-12-09')).replace('{from}', dayLabel('2026-12-10'));
  expect(await screen.findByText(words)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: o.startFrom.replace('{from}', dayLabel('2026-12-10')) }));
  expect(posts()).toHaveLength(1);
  await save();
  await waitFor(() => expect(posts()).toHaveLength(2));
  expect(posts()[1]?.[2]).toMatchObject({ startsOn: '2026-12-10' });
});

test('«cancel the unpaid package»: the lessons count, POST /subscriptions/:id/cancel, the error goes', async () => {
  failOnce(overlap({ id: ID, status: 'unpaid', until: '2026-12-09' }));
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  await fireEvent.press(await screen.findByRole('button', { name: o.cancelUnpaid }));
  expect(await screen.findByText(t.subscriptions.cancel.lessons.replace('{n}', '8'))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.subscriptions.cancel.confirm }));
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', `/subscriptions/${ID}/cancel`, { lessons: 8 }));
  await waitFor(() => expect(screen.queryByRole('button', { name: o.cancelUnpaid })).toBeNull());
});

test('a running package: the «until» words and no cancel', async () => {
  failOnce(overlap({ id: ID, status: 'active', until: '2026-12-09' }));
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  const words = o.overlap.replace('{until}', dayLabel('2026-12-09')).replace('{from}', dayLabel('2026-12-10'));
  expect(await screen.findByText(words)).toBeTruthy();
  expect(screen.queryByRole('button', { name: o.cancelUnpaid })).toBeNull();
});

test('409 duplicate: «open» and «cancel the unpaid package»', async () => {
  failOnce(new ApiError(409, { code: 'duplicate_open_package', id: ID }));
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  await save();
  expect(await screen.findByRole('button', { name: o.open })).toBeTruthy();
  expect(screen.getByRole('button', { name: o.cancelUnpaid })).toBeTruthy();
});
