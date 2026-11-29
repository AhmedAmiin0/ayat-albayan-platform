import { QueryClient } from '@tanstack/react-query';
import { aThreadDetail } from '@ab/shared/testing';
import { beforeEach, expect, it, vi } from 'vitest';
import { threadsQuery } from './api';
import { threadQuery } from './thread-query';
import { byPath, mockCall } from '@ab/testing/mock-call';

// docs/43 AU8: the chat's and the list's reads carry TanStack's signal, so a superseded or
// abandoned read is freed instead of finishing in the background.

const mockApiFetch = vi.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => mockApiFetch.mockReset().mockResolvedValue(aThreadDetail()));

it("a chat page's read gets the query's signal", async () => {
  const client = new QueryClient();
  await client.infiniteQuery(threadQuery('+966501234567'));
  const [path, init] = mockApiFetch.mock.calls[0] as [string, RequestInit];
  expect(path).toBe('/threads/%2B966501234567');
  expect(init.signal).toBeInstanceOf(AbortSignal);
});

it("the chats list's read gets the query's signal", async () => {
  mockApiFetch.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 30 });
  const client = new QueryClient();
  await client.query(threadsQuery({ page: 1 }));
  const [path, init] = mockApiFetch.mock.calls[0] as [string, RequestInit];
  expect(path).toContain('/threads?');
  expect(init.signal).toBeInstanceOf(AbortSignal);
});
