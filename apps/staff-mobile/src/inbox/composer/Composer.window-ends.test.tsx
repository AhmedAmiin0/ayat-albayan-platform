import { parseResponse, currentServerNow } from '@ab/client-core';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { act, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, inbound, thread } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';

// The 24 h window ends while the chat stays open on screen: the reopen bar must replace the box.

const mockApiFetch = jest.fn();
const mockApi = mockCall({ parse: parseResponse });
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const DAY = 24 * 60 * 60_000;
const GATE = { open: true, reason: null, queued: 0 };

beforeEach(() => jest.useFakeTimers({ advanceTimers: true }));
afterEach(() => jest.useRealTimers());

test('a window that ends while the chat is open turns the box into the reopen bar', async () => {
  const lastWord = new Date(currentServerNow().getTime() - DAY + 30_000).toISOString();
  const th = { ...thread, last_inbound_at: lastWord, session_open: true, try_after_window: true };
  mockApiFetch.mockImplementation(async (p: string) =>
    p === '/messages/gate' ? GATE : detail([inbound], { thread: th }),
  );
  await renderWithQuery(<ThreadScreen />, createTestQueryClient());
  await screen.findByText(inbound.body ?? '');
  expect(screen.queryByLabelText(t.inbox.reopenBar.closed)).toBeNull();
  await act(async () => {
    await jest.advanceTimersByTimeAsync(2 * 60_000);
  });
  expect(await screen.findByLabelText(t.inbox.reopenBar.closed)).toBeTruthy();
});
