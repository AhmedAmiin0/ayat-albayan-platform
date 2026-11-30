import { aThreadDetail } from '@ab/shared/testing';
import { canReply } from '@ab/shared';
import type { MessageView, ThreadView } from '@ab/shared';
import { QueryClient, type QueryKey } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { threadsQuery } from '@/features/messaging/inbox/api/api';
import { patchLiveCaches } from '@/features/messaging/inbox/api/live-patch/live-patch';
import { heldRead, listRow, live, msg, PHONE } from '@/features/messaging/inbox/api/patch-fixtures';
import { threadQuery } from '@/features/messaging/inbox/api/thread-query';
import { byPath, mockCall } from '@ab/testing/mock-call';

// docs/44 K1: the live patch is visual only and no read is folded. The patch cancels no read (a
// burst would starve them); the event's re-read (cancelRefetch: true, as live.ts) supersedes a
// stale one in flight and lands exactly what the server sent.

const mockApiFetch = vi.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const KEY = threadQuery(PHONE).queryKey;
const LIST = threadsQuery({ page: 1 });
const page = (...messages: MessageView[]) => aThreadDetail({ messages });
const list = (...items: ThreadView[]) => ({ items, total: items.length, page: 1, pageSize: 30 });
const first = (client: QueryClient) => client.getQueryData(KEY)?.pages[0]?.messages[0];
const listed = (client: QueryClient) => client.getQueryData(LIST.queryKey)?.items[0]?.last_status;
/** The event's re-read, as live.ts runs it. */
const reread = (client: QueryClient, queryKey: QueryKey) =>
  client.refetchQueries({ queryKey }, { cancelRefetch: true });

async function opened(m: MessageView) {
  const client = new QueryClient();
  mockApiFetch.mockResolvedValueOnce(page(m));
  await client.infiniteQuery(threadQuery(PHONE));
  return client;
}

/** A read of `queryKey` held in flight (the request is out) until `resolve`. */
async function inFlight(client: QueryClient, queryKey: QueryKey) {
  const stale = heldRead<unknown>();
  const calls = mockApiFetch.mock.calls.length;
  mockApiFetch.mockReturnValueOnce(stale.promise);
  const done = client.refetchQueries({ queryKey }).catch(() => undefined);
  await vi.waitFor(() => expect(mockApiFetch).toHaveBeenCalledTimes(calls + 1));
  return { resolve: stale.resolve, done };
}

beforeEach(() => mockApiFetch.mockReset());

it('an older chat read in flight is never cancelled by a patch; the re-read supersedes it', async () => {
  const client = await opened(msg('a', 'sent'));
  const old = await inFlight(client, KEY);
  const cancel = vi.spyOn(client, 'cancelQueries');
  patchLiveCaches(client, PHONE, [live('a', 'delivered')]);
  expect([cancel.mock.calls.length, first(client)?.status]).toEqual([0, 'delivered']);
  const fresh = page(msg('a', 'delivered', { delivered_at: '2026-11-07T10:01:00Z' }));
  mockApiFetch.mockResolvedValueOnce(fresh);
  const next = reread(client, KEY);
  old.resolve(page(msg('a', 'sent')));
  await Promise.all([next, old.done]);
  expect(first(client)).toEqual(fresh.messages[0]);
});

it('a list read in flight is never cancelled by a patch; the re-read supersedes it', async () => {
  const client = new QueryClient();
  mockApiFetch.mockResolvedValueOnce(list(listRow('sent')));
  await client.query(LIST);
  const old = await inFlight(client, LIST.queryKey);
  const cancel = vi.spyOn(client, 'cancelQueries');
  patchLiveCaches(client, PHONE, [live('a', 'delivered')]);
  expect(cancel).not.toHaveBeenCalled();
  mockApiFetch.mockResolvedValueOnce(list(listRow('read')));
  const fresh = reread(client, LIST.queryKey);
  old.resolve(list(listRow('sent')));
  await Promise.all([fresh, old.done]);
  expect(listed(client)).toBe('read');
});

it('an event that moves nothing (an inbound insert) cancels nothing', async () => {
  const client = await opened(msg('a', 'sent'));
  const old = await inFlight(client, KEY);
  const cancel = vi.spyOn(client, 'cancelQueries');
  patchLiveCaches(client, PHONE, [{ ...live('new', 'delivered'), d: 'inbound' }]);
  expect(cancel).not.toHaveBeenCalled();
  old.resolve(page(msg('a', 'sent'), msg('new', 'delivered')));
  await old.done;
  expect(client.getQueryData(KEY)?.pages[0]?.messages).toHaveLength(2);
});

it('a {phone}-only re-read never joins an older read: it starts after the event', async () => {
  const client = await opened(msg('a', 'queued'));
  const old = await inFlight(client, KEY);
  mockApiFetch.mockResolvedValueOnce(page(msg('a', 'sent')));
  const fresh = reread(client, KEY);
  old.resolve(page(msg('a', 'queued')));
  await Promise.all([fresh, old.done]);
  expect(first(client)?.status).toBe('sent');
});

it('a sent event moves the tick; the fresh read makes the bubble replyable', async () => {
  const client = await opened(msg('a', 'queued', { replyable: false }));
  patchLiveCaches(client, PHONE, [live('a', 'sent')]);
  expect([first(client)?.status, canReply(first(client) ?? {})]).toEqual(['sent', false]);
  mockApiFetch.mockResolvedValueOnce(page(msg('a', 'sent', { replyable: true })));
  await reread(client, KEY);
  expect(canReply(first(client) ?? {})).toBe(true);
});

it('a re-queue (failed → queued) shows queued, by the patch and by the fresh read', async () => {
  const client = await opened(msg('a', 'failed'));
  patchLiveCaches(client, PHONE, [live('a', 'queued')]);
  expect(first(client)?.status).toBe('queued');
  mockApiFetch.mockResolvedValueOnce(page(msg('a', 'queued')));
  await reread(client, KEY);
  expect(first(client)?.status).toBe('queued');
});
