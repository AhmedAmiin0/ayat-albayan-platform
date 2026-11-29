import { SYNC_LIMIT_DEFAULT } from '@ab/shared';
import { fetchSyncPage } from './sync-fetch';
import { answer, row } from './store-fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const CURSOR = '2026-11-06T10:00:00.000001+00:00~c0000000-0000-4000-8000-000000000001';

beforeEach(() => mockApi.reset('read'));

test('a first sync: no since, the default limit; the answer parsed', async () => {
  mockApi.onRead(() => answer({ messages: [row({ n: 1 })] }));
  const out = await fetchSyncPage(undefined);
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/threads/sync?limit=${SYNC_LIMIT_DEFAULT}`,
  });
  expect(out.messages).toEqual([row({ n: 1 })]);
});

test('a later sync passes the cursor, encoded', async () => {
  mockApi.onRead(() => answer());
  await fetchSyncPage(CURSOR);
  const since = encodeURIComponent(CURSOR);
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/threads/sync?since=${since}&limit=${SYNC_LIMIT_DEFAULT}`,
  });
  expect(since).toContain('%2B00%3A00'); // the «+» of the offset survives
});

test('a malformed answer throws (the engine keeps its mark and retries)', async () => {
  mockApi.onRead(() => ({ messages: 'x' }));
  await expect(fetchSyncPage(undefined)).rejects.toThrow();
});
