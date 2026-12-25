import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, money } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { balance, CHILD, profile, quote, saved } from '@/subscribe/fixtures';
import { SubscribeScreen } from '@/subscribe/SubscribeScreen/SubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));

const mockParams = { studentId: CHILD, renew: '1', plan: 'standard', minutes: '40' };
const make = t.inbox.subscription.make;

beforeEach(() => {
  mockApi.clear();
  mockApi.onRead(async ({ path }) => (path.endsWith('/balance') ? balance(null) : profile));
  mockApi.onWrite(async ({ path }) => (path === '/subscriptions/quote' ? quote : saved('new-sub')));
});

test('a renewal of a 40 minute package has no length chosen and cannot be saved until one is', async () => {
  await renderWithQuery(<SubscribeScreen />);
  expect(await screen.findByText(t.pricing.durationOpen)).toBeTruthy();
  await screen.findByRole('radio', { name: t.pricing.packages.standard.sessions, checked: true });
  expect(screen.getByRole('button', { name: make, disabled: true })).toBeTruthy();
  expect(screen.queryByText(t.subscriptions.price)).toBeNull();
  expect(mockApi.writes()).toEqual([]);

  await fireEvent.press(screen.getByRole('radio', { name: t.pricing.durations['45'] }));
  expect(await screen.findByText(money(180, 'SAR'))).toBeTruthy();
  expect(screen.queryByText(t.pricing.durationOpen)).toBeNull();
  await fireEvent.press(await screen.findByRole('button', { name: make, disabled: false }));
  await waitFor(() => expect(mockApi.writes().at(-1)?.path).toBe('/subscriptions'));
  expect(mockApi.writes().at(-1)?.body).toMatchObject({
    pricing: { tier: 'standard', duration: 45, discount: 0 },
  });
});
