import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { detail, message, PHONE, uid } from '@/inbox/shared/thread-fixtures';
import { threadKey } from './thread-cache';
import { useThread } from './use-thread';
import { mockCall } from '@ab/testing/mock-call';

// docs/37 NEW 4: pages go back by (created_at, id), so rows sharing a time are never skipped; a
// cache persisted by an older build (bare `before` strings) still loads after the OTA.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const AT = '2026-10-02T08:00:00.123456+00:00';
const OLDEST = uid('m-old');
const oldest = message({ id: OLDEST, created_at: AT, body: 'أ' });
const path = `/threads/${encodeURIComponent(PHONE)}`;
const asked = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map(([p]) => String(p));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('the next older page asks before + before_id of the oldest loaded row', async () => {
  mockApi.onRead(() => detail([oldest], { has_more: true }));
  const client = createTestQueryClient();
  const { result } = await renderHook(() => useThread(PHONE), { wrapper: queryWrapper(client) });
  await waitFor(() => expect(result.current.hasNextPage).toBe(true));
  await act(() => result.current.fetchNextPage());
  expect(asked()).toContain(`${path}?before=${encodeURIComponent(AT)}&before_id=${OLDEST}`);
});

test('a cache persisted by an older build (bare `before` strings) still refetches', async () => {
  mockApi.onRead(() => detail([oldest], { has_more: true }));
  const client = createTestQueryClient();
  const page = detail([oldest], { has_more: true });
  client.setQueryData(threadKey(PHONE), { pages: [page, page], pageParams: [undefined, AT] });
  const { result } = await renderHook(() => useThread(PHONE), { wrapper: queryWrapper(client) });
  await act(() => result.current.refetch());
  expect(asked()).toContain(path);
  expect(asked()).toContain(`${path}?before=${encodeURIComponent(AT)}&before_id=${OLDEST}`);
  expect(result.current.isError).toBe(false);
});
