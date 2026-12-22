import { crmInboxKeys } from '@ab/client-core';
import type { ThreadView } from '@ab/shared';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { listCache, PHONE, sentText, thread, uid } from '@/inbox/shared/thread-fixtures';
import { refreshInbox, threadListKey } from '@/inbox/thread/hooks/inbox-sync/inbox-sync';
import type { ThreadListCache } from '@/inbox/thread/hooks/thread-list-cache';
import { useSendMessage } from '@/inbox/thread/hooks/use-thread';
import { threadKeys } from '@/core/lib/keys';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const other: ThreadView = { ...thread, phone_e164: '+966500000001', display_name: 'سارة' };
const ALL = ['threads', 'list', { search: '', unread: false }];
const UNREAD = ['threads', 'list', { search: '', unread: true }];
const HIDDEN_LISTS = { queryKey: threadListKey, refetchType: 'none' };
const top = (client: ReturnType<typeof createTestQueryClient>, key: unknown[]) =>
  client.getQueryData<ThreadListCache>(key)?.pages[0]?.items[0];

beforeEach(() => jest.clearAllMocks());

test('refreshInbox: the thread (and its search window), every chats list, the tab badge and «القوائم»; no phone → every chat', async () => {
  const client = createTestQueryClient();
  const spy = jest.spyOn(client, 'invalidateQueries');
  await refreshInbox(client, PHONE);
  const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
  expect(keys).toEqual([
    threadListKey,
    crmInboxKeys.lists(),
    ['threads', 'nav-count'],
    ['chat-lists'],
    ['threads', PHONE],
    ['thread-at', PHONE],
  ]);
  spy.mockClear();
  await refreshInbox(client);
  expect(spy.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ['chat-lists'],
    ['threads'],
  ]);
});

test('a send moves the chat to the top of every cached list at once, then marks the lists stale', async () => {
  let answer: (row: unknown) => void = () => undefined;
  mockApi.onWrite(() => new Promise((resolve) => (answer = resolve)));
  const client = createTestQueryClient();
  client.setQueryData(ALL, listCache([other, thread]));
  client.setQueryData(UNREAD, listCache([other]));
  const spy = jest.spyOn(client, 'invalidateQueries');
  const { result } = await renderHook(() => useSendMessage(PHONE), {
    wrapper: queryWrapper(client),
  });
  await act(async () =>
    result.current.mutate({ id: uid('p1'), out: { kind: 'text', text: 'وصلت' } }),
  );
  // Before the API answers: on top, with the provisional row as its last message.
  await waitFor(() =>
    expect(top(client, ALL)).toMatchObject({
      phone_e164: PHONE,
      last_body: 'وصلت',
      last_status: 'queued',
    }),
  );
  expect(top(client, UNREAD)).toBe(other); // a list without the chat waits for its refetch
  expect(spy).not.toHaveBeenCalledWith(expect.objectContaining({ queryKey: threadListKey }));
  await act(async () => answer(sentText({ id: uid('p1'), body: 'وصلت', status: 'sent' })));
  // The list is under the chat: marked stale, not read again until it shows (docs/43 AU2).
  await waitFor(() => expect(spy).toHaveBeenCalledWith(HIDDEN_LISTS));
  expect(spy).toHaveBeenCalledWith({ queryKey: threadKeys.chat(PHONE) });
});
