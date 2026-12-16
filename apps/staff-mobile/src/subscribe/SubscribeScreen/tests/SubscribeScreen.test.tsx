import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { cachedThread, detail, PHONE } from '@/inbox/shared/thread-fixtures';
import { t, ltr, money } from '@ab/mobile-kit';
import { pickDay } from '@/test/pickers/native-picker';
import { localDay } from '@/core/lib/money/format';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { balance, CHILD, profile, quote, saved, SISTER } from '@/subscribe/fixtures';
import { SubscribeScreen } from '@/subscribe/SubscribeScreen/SubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockBack = jest.fn();
const mockParams = jest.fn((): Record<string, string> => ({ studentId: CHILD }));
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockParams(),
}));

const p = t.pricing;
const radio = (name: string) => fireEvent.press(screen.getByRole('radio', { name }));
const sent = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === path);
const saveButton = () =>
  screen.findByRole('button', { name: t.inbox.subscription.make, disabled: false });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-10-02T09:00:00Z'), advanceTimers: true });
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(async ({ path }) => (path.endsWith('/balance') ? balance(null) : profile));
  mockApi.onWrite(async ({ method: _method, path }) =>
    path === '/subscriptions/quote' ? quote : saved('new-sub'),
  );
});
afterEach(() => jest.useRealTimers());

test('pick the package → the API’s price → a day on the date dialog → «أنشئ الاشتراك»: POST /subscriptions, «تم تسجيل الاشتراك», back to the chat', async () => {
  const client = createTestQueryClient();
  client.setQueryData(threadKey(PHONE), cachedThread(detail([])));
  await renderWithQuery(<SubscribeScreen />, client);
  expect(await screen.findByText(money(180, 'SAR'))).toBeTruthy();
  expect(screen.getByText(`يوسف · ${ltr('AB-0183')}`)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: `/students/${CHILD}` });
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/subscriptions/quote',
    body: {
      studentId: CHILD,
      pricing: { duration: 45, discount: 0, tier: 'standard' },
    },
  });

  await radio(p.packages.premium.sessions);
  await radio(p.durations['60']);
  // The admin keeps the free 0–100 field beside the pills.
  const free = screen
    .getAllByLabelText(p.steps.discount)
    .filter((e) => e.props.keyboardType === 'decimal-pad');
  expect(free).toHaveLength(1);
  await radio(p.discounts['10']);
  await radio(p.countries.AE);
  const pricing = { duration: 60, discount: 10, country: 'AE', tier: 'premium' };
  await waitFor(() =>
    expect(sent('/subscriptions/quote').at(-1)?.[2]).toEqual({ studentId: CHILD, pricing }),
  );
  expect(screen.getByText(localDay('2026-10-02'))).toBeTruthy(); // today
  await pickDay('start-day-open', '2026-10-03');

  await fireEvent.press(await saveButton());
  expect(await screen.findByText(t.subscriptions.saved)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.subscription.backToChat }));
  expect(mockBack).toHaveBeenCalledTimes(1);
  expect(sent('/subscriptions')).toEqual([
    [
      'POST',
      '/subscriptions',
      {
        studentId: CHILD,
        pricing,
        startsOn: '2026-10-03',
        notes: null,
        clientRequestId: expect.any(String),
        expectedPrice: 180,
      },
    ],
  ]);
  expect(client.getQueryState(threadKey(PHONE))?.isInvalidated).toBe(true);
});

test('a sibling can be picked instead; the quote follows the child', async () => {
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByRole('radio', { name: 'سارة' });
  await radio('سارة');
  await waitFor(() =>
    expect(sent('/subscriptions/quote').at(-1)?.[2]).toMatchObject({ studentId: SISTER }),
  );
  expect(screen.getByText(`سارة · ${ltr('AB-0184')}`)).toBeTruthy();
});

test('after booking a package: its size, length and first lesson day are already picked', async () => {
  mockParams.mockReturnValue({ studentId: CHILD, pkg: '8', minutes: '60', startsOn: '2026-10-04' });
  await renderWithQuery(<SubscribeScreen />);
  await screen.findByText(money(180, 'SAR'));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/subscriptions/quote',
    body: {
      studentId: CHILD,
      pricing: { duration: 60, discount: 0, tier: 'starter' },
    },
  });
  expect(screen.getByText(localDay('2026-10-04'))).toBeTruthy();
});

test('no price yet (offline): «أنشئ الاشتراك» stays off and the quote offers a retry', async () => {
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await renderWithQuery(<SubscribeScreen />);
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(
    screen.getByRole('button', { name: t.inbox.subscription.make, disabled: true }),
  ).toBeTruthy();
});

test('from «جدّد الاشتراك» the screen says so in its title', async () => {
  mockParams.mockReturnValue({ studentId: CHILD, renew: '1' });
  await renderWithQuery(<SubscribeScreen />);
  expect(await screen.findByRole('header', { name: t.inbox.subscription.renew })).toBeTruthy();
});
