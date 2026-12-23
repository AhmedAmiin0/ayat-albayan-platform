import { THREAD_FULL_LIVE_MS } from '@ab/client-core';
import { QueryClient } from '@tanstack/react-query';
import { aThreadDetail } from '@ab/shared/testing';
import { beforeEach, expect, it, vi } from 'vitest';
import { env } from '@ab/web-kit';
import { threadsQuery } from './api';
import { inboxLive } from './live';
import { threadQuery } from './thread-query';
import { mockCall } from '@ab/testing/mock-call';

// docs/43 AU8: the chat's and the list's reads carry TanStack's signal, so a superseded or
// abandoned read is freed instead of finishing in the background.

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(() => aThreadDetail());
});

it("a chat page's read gets the query's signal", async () => {
  const client = new QueryClient();
  await client.infiniteQuery(threadQuery('+966501234567'));
  const [read] = mockApi.reads();
  expect(read?.path).toBe('/threads/%2B966501234567');
  expect(read?.signal).toBeInstanceOf(AbortSignal);
});

it("the chats list's read gets the query's signal", async () => {
  mockApi.onRead(() => ({ items: [], total: 0, page: 1, pageSize: 30 }));
  const client = new QueryClient();
  await client.query(threadsQuery({ page: 1 }));
  const [read] = mockApi.reads();
  expect(read?.path).toContain('/threads?');
  expect(read?.signal).toBeInstanceOf(AbortSignal);
});

it('re-reads the whole chat every 5 min while realtime is live, else at the offline pace', () => {
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  const every = () => {
    const interval = threadQuery('+966501234567').refetchInterval;
    return typeof interval === 'function' ? interval(undefined as never) : interval;
  };
  expect(every()).toBe(env.threadFullRefreshMs);
  inboxLive.setLive(true);
  expect(every()).toBe(THREAD_FULL_LIVE_MS);
  inboxLive.setLive(false);
  vi.spyOn(document, 'hasFocus').mockReturnValue(false);
  expect(every()).toBe(false);
});
