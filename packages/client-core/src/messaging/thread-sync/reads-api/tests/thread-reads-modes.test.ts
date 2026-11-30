import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { threadReadCalls } from '../thread-reads-api';

const ID = 'c0000000-0000-4000-8000-000000000001';
const AT = '2026-10-27T10:00:00.000Z';
const PHONE = '+966500000001';
const PAGE = {
  thread: null,
  messages: [],
  has_more: false,
  lessons: [],
  people: { guardian: null, lead: null, students: [] },
};
const DELTA = { messages: [], has_more: false, pending: [] };

describe('thread read calls: a chat page', () => {
  it('asks the page by its keyset on the encoded phone, with the caller signal', async () => {
    const api = answeringCall(PAGE);
    const { signal } = new AbortController();
    const query = { before: AT, before_id: ID };
    await expect(threadReadCalls(api.call).page({ phone: PHONE, query, signal })).resolves.toEqual(
      PAGE,
    );
    const search = `?before=${encodeURIComponent(AT)}&before_id=${ID}`;
    const path = `/threads/%2B966500000001${search}`;
    expect(api.requests()).toEqual([{ method: 'GET', path, signal }]);
  });

  it('asks the newest page with no query', async () => {
    const api = answeringCall(PAGE);
    await threadReadCalls(api.call).page({ phone: PHONE, query: {} });
    expect(api.requests()).toEqual([{ method: 'GET', path: '/threads/%2B966500000001' }]);
  });

  it('refuses a delta where a page was asked', async () => {
    const api = answeringCall(DELTA);
    const asked = threadReadCalls(api.call).page({ phone: PHONE, query: {} });
    await expect(asked).rejects.toBeInstanceOf(ApiError);
  });
});

describe('thread read calls: a chat delta', () => {
  it('asks what changed after the newest row, with the pending ids', async () => {
    const api = answeringCall(DELTA);
    const query = { after: AT, pending: ID };
    await expect(threadReadCalls(api.call).delta({ phone: PHONE, query })).resolves.toEqual(DELTA);
    const search = `?after=${encodeURIComponent(AT)}&pending=${ID}`;
    expect(api.requests()).toEqual([{ method: 'GET', path: `/threads/%2B966500000001${search}` }]);
  });

  it('refuses a page where a delta was asked', async () => {
    const api = answeringCall(PAGE);
    const asked = threadReadCalls(api.call).delta({ phone: PHONE, query: { after: AT } });
    await expect(asked).rejects.toBeInstanceOf(ApiError);
  });
});
