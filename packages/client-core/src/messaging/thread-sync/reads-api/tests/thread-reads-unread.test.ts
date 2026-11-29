import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { threadReadCalls } from '../thread-reads-api';

describe('thread read calls: unread', () => {
  it('asks the chats list for one unread row with the caller signal', async () => {
    const api = answeringCall({ items: [], total: 4, page: 1, pageSize: 1 });
    const abort = new AbortController();
    const page = await threadReadCalls(api.call).unread(abort.signal);
    expect(page.total).toBe(4);
    expect(api.requests()).toEqual([
      { method: 'GET', path: '/threads?unread=true&page=1&pageSize=1', signal: abort.signal },
    ]);
  });

  it('refuses an answer whose total is not a whole number', async () => {
    for (const total of [1.5, '3', undefined]) {
      const api = answeringCall({ items: [], total, page: 1, pageSize: 1 });
      await expect(threadReadCalls(api.call).unread()).rejects.toBeInstanceOf(ApiError);
    }
  });
});
