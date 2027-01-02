import { parseResponse, currentServerNow } from '@ab/client-core';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, inbound, thread } from '@/inbox/shared/thread-fixtures';
import { InboxScreen } from '@/inbox/screens/InboxScreen';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';

// Opening a chat whose 24 h window is closed sends NOTHING (an admin
// opened one at night and the family got the welcome template). The starter goes on send only.
// Fakes only.

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall({ parse: parseResponse });
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ back: jest.fn(), canGoBack: () => true, push: jest.fn() }),
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const minutesAgo = (n: number) => new Date(currentServerNow().getTime() - n * 60_000).toISOString();
const CLOSED = { ...thread, last_inbound_at: minutesAgo(3 * 24 * 60), session_open: false };
const GATE = { open: true, reason: null, queued: 0 };

async function open(th: typeof thread) {
  mockApiFetch.mockImplementation(async (p: string) =>
    p === '/messages/gate' ? GATE : detail([inbound], { thread: th }),
  );
  await renderWithQuery(<ThreadScreen />, createTestQueryClient());
  await screen.findByText(inbound.body ?? '');
}

beforeEach(() => {
  mockApiFetch.mockReset();
  mockApiSend.mockReset();
});

test('a closed Kapso chat: no request on open; the bar offers the reopen', async () => {
  await open({ ...CLOSED, try_after_window: true });
  expect(await screen.findByLabelText(t.inbox.reopenBar.closed)).toBeTruthy();
  expect(mockApiSend).not.toHaveBeenCalled();
  expect(mockApiFetch.mock.calls.some((c) => String(c[0]).includes('/reopen'))).toBe(false);
});

test('a closed chat with templates only: no request either', async () => {
  await open(CLOSED);
  expect(mockApiSend).not.toHaveBeenCalled();
});

test('the list of closed chats never asks', async () => {
  mockApiFetch.mockResolvedValue({
    items: [CLOSED, { ...CLOSED, phone_e164: '+966552147731', display_name: 'أم يوسف' }],
    total: 2,
    page: 1,
    pageSize: 25,
  });
  await renderWithQuery(<InboxScreen />);
  await screen.findByText('أم يوسف');
  expect(mockApiSend).not.toHaveBeenCalled();
});
