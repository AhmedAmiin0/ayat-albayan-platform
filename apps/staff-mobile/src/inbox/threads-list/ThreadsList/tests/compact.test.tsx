import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { thread } from '@/inbox/shared/thread-fixtures';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList/ThreadsList';
import { inboxDensity } from '@/inbox/threads-list/density';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const ago = (minutes: number) =>
  new Date(currentServerNow().getTime() - minutes * 60_000).toISOString();
const SOON = { ...thread, last_direction: 'inbound' as const, last_inbound_at: ago(23 * 60 - 1) };
const COMPACT = t.crm.inbox.density.compact;
const toggle = () => screen.getByRole('button', { name: COMPACT });
const rowStyle = () => screen.getByTestId('chat-row');
const W = t.crm.inbox.window;
const ONE_HOUR = W.chip.replace('{hours}', W.hours.one);

beforeEach(() => {
  inboxDensity.getState().setCompact(false);
  mockApi.reset('read');
  mockApi.answer('GET', '/chat-lists', []);
  mockApi.onRead(async () => ({ items: [SOON], total: 1, page: 1, pageSize: 25 }));
});

async function show() {
  await renderWithQuery(<ThreadsList />, createTestQueryClient());
  await screen.findByTestId('chat-row');
}

test('roomy by default: 76pt rows; «عرض مضغوط» says it is off', async () => {
  await show();
  expect(toggle().props.accessibilityState).toMatchObject({ selected: false });
  expect(rowStyle()).toHaveStyle({ minHeight: 76 });
});

test('«عرض مضغوط»: 56pt rows, the reply-deadline chip kept, the choice saved on this device', async () => {
  await show();
  await fireEvent.press(toggle());
  expect(toggle().props.accessibilityState).toMatchObject({ selected: true });
  expect(rowStyle()).toHaveStyle({ minHeight: 56 });
  expect(screen.getByText(ONE_HOUR)).toBeTruthy();
  await waitFor(async () =>
    expect(await AsyncStorage.getItem('ab.inbox.density')).toContain('"compact":true'),
  );
});

test('a chat whose window closes within two hours shows the deadline chip in either density', async () => {
  await show();
  expect(screen.getByText(ONE_HOUR)).toBeTruthy();
});

test('under an hour left the chip counts the minutes: «تبقّى 45 دقيقة للرد»', async () => {
  mockApi.onRead(async () => ({
    items: [{ ...SOON, last_inbound_at: ago(24 * 60 - 45) }],
    total: 1,
    page: 1,
    pageSize: 25,
  }));
  await show();
  expect(
    screen.getByText(W.chip.replace('{hours}', W.minutes.other.replace('{n}', '45'))),
  ).toBeTruthy();
});

test('no chip while the window has hours left, nor once it closed', async () => {
  mockApi.onRead(async () => ({
    items: [
      { ...SOON, last_inbound_at: ago(60) },
      { ...SOON, phone_e164: '+966500000001', last_inbound_at: ago(30 * 60) },
    ],
    total: 2,
    page: 1,
    pageSize: 25,
  }));
  await renderWithQuery(<ThreadsList />, createTestQueryClient());
  await screen.findAllByTestId('chat-row');
  expect(screen.queryByText(new RegExp(W.chip.replace('{hours}', '.+')))).toBeNull();
});
