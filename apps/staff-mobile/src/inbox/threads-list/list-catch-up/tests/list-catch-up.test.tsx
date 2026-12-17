import { deviceNowMs } from '@ab/client-core';
import type { ThreadView } from '@ab/shared';
import type { MessageStatus } from '@ab/catalog';
import { renderHook } from '@testing-library/react-native';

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
import { refreshLists, threadListKey } from '@/inbox/thread/hooks/inbox-sync';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import type { ThreadListCache } from '@/inbox/thread/hooks/thread-list-cache';
import { useListCatchUp } from '@/inbox/threads-list/list-catch-up/list-catch-up';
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
type Client = ReturnType<typeof createTestQueryClient>;
const listed = (client: Client) => client.getQueryData<ThreadListCache>(KEY)?.pages[0]?.items[0];

beforeEach(() => {
  mockFocused = true;
  mockApi.reset('read');
});

async function catchUp(client: Client) {
  const wrapper = queryWrapper(client);
  const initialProps = { focused: false };
  return renderHook((props: { focused: boolean }) => useListCatchUp(KEY, props.focused), {
    wrapper,
    initialProps,
  });
}

test("back on screen: the chat's tick lands in the cache at once, keeping the list's time", async () => {
  const client = createTestQueryClient();
  client.setQueryData(KEY, listCache([row('queued')]), { updatedAt: 1000 });
  const refetch = jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
  const hook = await catchUp(client);
  client.setQueryData(threadKey(PHONE), chatWith('delivered'));
  expect(listed(client)?.last_status).toBe('queued'); // hidden: nothing written
  await hook.rerender({ focused: true });
  expect(listed(client)?.last_status).toBe('delivered');
  expect(client.getQueryState(KEY)?.dataUpdatedAt).toBe(1000);
  expect(refetch).toHaveBeenCalledTimes(1); // back from hidden: one read
});

test('back on screen it reads though no mark was set while hidden (a lost event)', async () => {
  const client = createTestQueryClient();
  const refetch = jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
  const listReads = () => refetch.mock.calls.filter(([f]) => f?.queryKey?.[1] === 'list');
  const t0 = deviceNowMs();
  const now = jest.spyOn(Date, 'now').mockReturnValue(t0);
  const hook = await catchUp(client); // hidden: chat A on top
  refreshLists(client); // opening A marks the hidden list at t0…
  // …a hidden read (resume / reconnect) lands after the mark: nothing is missed any more…
  client.setQueryData(KEY, listCache([row('queued')]), { updatedAt: t0 + 1_000 });
  now.mockReturnValue(t0 + 5_000); // …then B's event is lost, and she goes back 4 s later
  await hook.rerender({ focused: true });
  expect(listReads()).toEqual([[{ queryKey: KEY, exact: true }, { cancelRefetch: false }]]);
  now.mockRestore();
});

test('a return right after a read adds no second read', async () => {
  const client = createTestQueryClient();
  const refetch = jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
  const hook = await catchUp(client);
  client.setQueryData(KEY, listCache([row('queued')]), { updatedAt: deviceNowMs() });
  await hook.rerender({ focused: true });
  expect(refetch).not.toHaveBeenCalled();
});

test('a list that missed a change while hidden reads again when it shows; shown, it reads at once', async () => {
  const client = createTestQueryClient();
  client.setQueryData(KEY, listCache([row('queued')]), { updatedAt: 1000 });
  const refetch = jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const listReads = () => refetch.mock.calls.filter(([f]) => f?.queryKey?.[1] === 'list');
  const read = [{ queryKey: KEY, exact: true }, { cancelRefetch: false }];
  const hook = await catchUp(client);
  refreshLists(client); // nothing on screen: marked only (docs/43 AU2)
  expect(invalidate).toHaveBeenCalledWith({ queryKey: threadListKey, refetchType: 'none' });
  expect(listReads()).toEqual([]);
  client.setQueryData(threadKey(PHONE), chatWith('sent')); // the lift on return keeps the time
  await hook.rerender({ focused: true });
  expect(listed(client)?.last_status).toBe('sent');
  expect(listReads()).toEqual([read]);
  refetch.mockClear();
  refreshLists(client); // on screen: read now
  expect(listReads()).toEqual([read]);
  await hook.rerender({ focused: false });
  refetch.mockClear();
  refreshLists(client); // hidden again: it waits
  expect(listReads()).toEqual([]);
  await hook.unmount();
});
