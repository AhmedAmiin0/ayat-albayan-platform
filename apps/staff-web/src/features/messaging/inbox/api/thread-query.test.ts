import { QueryClient } from '@tanstack/react-query';
import { aThreadDetail } from '@ab/shared/testing';
import { beforeEach, expect, it, vi } from 'vitest';
import { threadsQuery } from './api';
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
