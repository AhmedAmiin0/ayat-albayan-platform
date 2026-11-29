import { beforeEach, describe, expect, it, vi } from 'vitest';
import { unreadCountQuery } from './unread-count';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => mockApi.reset());

describe('unreadCountQuery: the read', () => {
  it('asks the chats list for one unread row and answers its total', async () => {
    mockApi.onRead(() => ({ items: [], total: 7, page: 1, pageSize: 1 }));
    const abort = new AbortController();
    await expect(unreadCountQuery(true).queryFn({ signal: abort.signal })).resolves.toBe(7);
    expect(mockApi.reads()).toEqual([
      { method: 'GET', path: '/threads?unread=true&page=1&pageSize=1', signal: abort.signal },
    ]);
  });

  it('a malformed answer fails the query', async () => {
    mockApi.onRead(() => ({ total: '3' }));
    const abort = new AbortController();
    await expect(unreadCountQuery(true).queryFn({ signal: abort.signal })).rejects.toThrow();
  });
});
