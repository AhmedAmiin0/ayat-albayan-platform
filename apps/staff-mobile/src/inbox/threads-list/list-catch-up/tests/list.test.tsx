import type { ThreadView } from '@ab/shared';
import type { MessageStatus } from '@ab/catalog';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import {
  cachedThread,
  delivered,
  detail,
  inbound,
  listCache,
  PHONE,
  thread,
} from '@/inbox/shared/thread-fixtures';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { useThreadList } from '@/inbox/threads-list/use-thread-list';
import { mockCall } from '@ab/testing/mock-call';

// docs/43 §2 (the owner's «pending in the list»): the list row follows the tick its chat merged.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
let mockFocused = true;
jest.mock('@ab/mobile-kit/ui/connecting/use-screen-focus', () => ({
  useScreenFocused: () => mockFocused,
}));

const KEY = ['threads', 'list', { search: '', unread: false }];
const row = (last_status: MessageStatus): ThreadView => ({ ...thread, last_status });
const chatWith = (status: MessageStatus) =>
  cachedThread(detail([inbound, { ...delivered, status }]));
const page = (status: MessageStatus) => ({ items: [row(status)], total: 1, page: 1, pageSize: 25 });
type Client = ReturnType<typeof createTestQueryClient>;

beforeEach(() => {
  mockFocused = true;
  mockApi.reset('read');
});

const mountList = (client: Client) =>
  renderHook(() => useThreadList({ search: '', unread: false }), { wrapper: queryWrapper(client) });

test('a list answer still saying pending shows the ✓ a newer chat read already merged', async () => {
  mockApi.onRead(() => new Promise(() => undefined)); // its own refetch never answers
  const client = createTestQueryClient();
  client.setQueryData(KEY, listCache([row('queued')]), { updatedAt: 1000 });
  client.setQueryData(threadKey(PHONE), chatWith('sent'));
  const { result } = await mountList(client);
  await waitFor(() => expect(result.current.items[0]?.last_status).toBe('sent'));
});

test('a chat copy older than the list never lifts it (a delivered message the server re-queued)', async () => {
  mockApi.onRead(() => new Promise(() => undefined));
  const client = createTestQueryClient();
  client.setQueryData(threadKey(PHONE), chatWith('delivered'), { updatedAt: 500 });
  client.setQueryData(KEY, listCache([row('queued')]), { updatedAt: 1000 });
  const { result } = await mountList(client);
  await waitFor(() => expect(result.current.items).toHaveLength(1));
  expect(result.current.items[0]?.last_status).toBe('queued');
});

test('the list answer wins when it is further along, or failed', async () => {
  mockApi.onRead(() => page('read'));
  const client = createTestQueryClient();
  client.setQueryData(threadKey(PHONE), chatWith('sent'));
  const wrapper = queryWrapper(client);
  const { result } = await renderHook(() => useThreadList({ search: '', unread: false }), {
    wrapper,
  });
  await waitFor(() => expect(result.current.items[0]?.last_status).toBe('read'));
  mockApi.onRead(() => page('failed'));
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(result.current.items[0]?.last_status).toBe('failed'));
});
