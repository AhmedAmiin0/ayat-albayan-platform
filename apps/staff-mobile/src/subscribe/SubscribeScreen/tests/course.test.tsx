import { fireEvent, screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { fullAccessMe } from '@/test/staff-me';
import { balance, CHILD, profile, quote, savedFor } from '@/subscribe/fixtures';
import { SubscribeScreen } from '@/subscribe/SubscribeScreen/SubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
const mockParams = jest.fn((): Record<string, string> => ({ studentId: CHILD, renew: '1' }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: (h: unknown) => mockReplace(h) },
  useLocalSearchParams: () => mockParams(),
}));

const course = { name: t.booking.bookCourseDays };

async function save(client = createTestQueryClient()) {
  await renderWithQuery(<SubscribeScreen />, client);
  const make = { name: t.inbox.subscription.make, disabled: false };
  await fireEvent.press(await screen.findByRole('button', make));
  expect(await screen.findByText(t.subscriptions.saved)).toBeTruthy();
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-10-02T09:00:00Z'), advanceTimers: true });
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(async ({ path }) => (path.endsWith('/balance') ? balance(null) : profile));
  mockApi.onWrite(async ({ path, body }) =>
    path === '/subscriptions/quote' ? quote : savedFor(body),
  );
});
afterEach(() => jest.useRealTimers());

test('a renewal saved active: «احجز أيام الحلقات الآن» goes on to the course wizard', async () => {
  mockApi.onWrite(async ({ path, body }) =>
    path === '/subscriptions/quote' ? quote : { ...savedFor(body), status: 'active' },
  );
  await save();
  await fireEvent.press(screen.getByRole('button', course));
  expect(mockReplace).toHaveBeenCalledWith({
    pathname: '/inbox/sales-course',
    params: { studentId: CHILD },
  });
});

test('saved unpaid: no booking yet, the wizard would ask for the payment first', async () => {
  mockApi.onWrite(async ({ path, body }) =>
    path === '/subscriptions/quote' ? quote : { ...savedFor(body), status: 'unpaid' },
  );
  await save();
  expect(screen.queryByRole('button', course)).toBeNull();
});

test('staff who cannot book (no booking.write): only the way back', async () => {
  const client = createTestQueryClient();
  const me = fullAccessMe();
  const permissions = me.permissions.filter((key) => key !== 'booking.write');
  client.setQueryData(pathKey('/auth/me'), { ...me, permissions });
  await save(client);
  expect(screen.queryByRole('button', course)).toBeNull();
  expect(screen.getByRole('button', { name: t.inbox.subscription.backToChat })).toBeTruthy();
});
