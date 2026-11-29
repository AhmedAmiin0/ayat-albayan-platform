import { connectivity } from '../connectivity/connectivity';
import { call } from './api';
import { READ_TIMEOUT_MS, SEND_TIMEOUT_MS } from '@ab/client-core';
import { supabase } from './supabase';
import { defineRoute, routePath } from '@ab/core';
import { z } from 'zod';

const routes = {
  threads: defineRoute({ method: 'GET', path: '/threads', response: z.unknown() }),
  threadsX: defineRoute({ method: 'GET', path: '/threads/x', response: z.unknown() }),
  threadsXText: defineRoute({ method: 'POST', path: '/threads/x/text', response: z.unknown() }),
  public: defineRoute({ method: 'GET', path: '/public', response: z.unknown() }),
  threadsMessagesM1Pdf: defineRoute({
    method: 'GET',
    path: '/threads/%2B9665/messages/m1/pdf/1',
    response: z.unknown(),
  }),
  threadsMediaM1: defineRoute({
    method: 'GET',
    path: '/threads/%2B9665/media/m1',
    response: z.unknown(),
  }),
};

// The read deadline covers the whole apiFetch, token included: a chat read stuck across
// a background pinned the chats list. jest.setup.cjs mocks Supabase and connectivity.
jest.mock('./env', () => ({ env: { apiUrl: 'http://api' } }));

const getSession = jest.mocked(supabase.auth.getSession);
const mockFetch = jest.fn();
const session = { data: { session: { access_token: 'tok' } }, error: null };
const never = () => new Promise<never>(() => undefined);

beforeEach(() => {
  jest.useFakeTimers();
  mockFetch.mockReset();
  globalThis.fetch = mockFetch;
  jest.mocked(connectivity.reportFailure).mockClear();
  jest.mocked(connectivity.probeNow).mockClear();
  getSession.mockReset();
});
afterEach(() => jest.useRealTimers());

/** The read fails as no answer; `failures`: what the connection state heard. */
async function expectNoAnswerAtDeadline(read: Promise<unknown>, failures: number) {
  const settled = expect(read).rejects.toEqual(new TypeError('Network request failed'));
  await jest.advanceTimersByTimeAsync(READ_TIMEOUT_MS);
  await settled;
  expect(connectivity.reportFailure).toHaveBeenCalledTimes(failures);
}

test('getSession() never resolves: the GET fails at the deadline, the API is not blamed', async () => {
  getSession.mockImplementation(never);
  // A hung token refresh: one /health probe decides, no reconnect refetch to hang on it again.
  await expectNoAnswerAtDeadline(call({ path: routePath(routes.threads) }), 0);
  expect(connectivity.probeNow).toHaveBeenCalledTimes(1);
  expect(mockFetch).not.toHaveBeenCalled();
});

test('a sent GET with no answer rejects at the deadline and its fetch is aborted', async () => {
  getSession.mockResolvedValue(session as never);
  mockFetch.mockImplementation(never);
  await expectNoAnswerAtDeadline(call({ path: routePath(routes.threadsX) }), 1);
  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(init.signal?.aborted).toBe(true);
});

test('a write (POST) keeps waiting past the read deadline, then ends as no answer at 30 s', async () => {
  // docs/43 AU10: a hung POST used to keep the chat's send in flight forever (BUG2).
  getSession.mockResolvedValue(session as never);
  mockFetch.mockImplementation(never);
  const onDone = jest.fn();
  const send = call({ method: 'POST', path: routePath(routes.threadsXText), body: { text: 'hi' } });
  void send.then(onDone, onDone);
  await jest.advanceTimersByTimeAsync(READ_TIMEOUT_MS);
  expect(onDone).not.toHaveBeenCalled();
  expect(connectivity.reportFailure).not.toHaveBeenCalled();
  await expectNoAnswerAtDeadline(send, 1);
  expect(SEND_TIMEOUT_MS).toBeGreaterThan(READ_TIMEOUT_MS);
  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(init.signal?.aborted).toBe(true);
});

test('a failed token refresh is no answer, not an unauthenticated request', async () => {
  getSession.mockResolvedValue({
    data: { session: null },
    error: new Error('fetch failed'),
  } as never);
  await expect(call({ path: routePath(routes.threads) })).rejects.toBeInstanceOf(TypeError);
  expect(mockFetch).not.toHaveBeenCalled();
});

test('signed out (no session, no error) still sends, without a token', async () => {
  getSession.mockResolvedValue({ data: { session: null }, error: null });
  mockFetch.mockResolvedValue(new Response('{}', { status: 200 }));
  await call({ path: routePath(routes.public) });
  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(new Headers(init.headers).get('Authorization')).toBeNull();
});

test("the caller's signal (TanStack's) aborts the fetch", async () => {
  getSession.mockResolvedValue(session as never);
  mockFetch.mockImplementation(never);
  const caller = new AbortController();
  const read = call({ path: routePath(routes.threads), signal: caller.signal });
  await jest.advanceTimersByTimeAsync(0);
  caller.abort();
  await expect(read).rejects.toMatchObject({ name: 'AbortError' });
  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(init.signal?.aborted).toBe(true);
  expect(connectivity.reportFailure).not.toHaveBeenCalled();
});

test('a chat PDF page (rendered by the API first) is not cut at 20 s', async () => {
  getSession.mockResolvedValue(session as never);
  mockFetch.mockImplementation(never);
  const onDone = jest.fn();
  void call({ path: routePath(routes.threadsMessagesM1Pdf) }).then(onDone, onDone);
  await jest.advanceTimersByTimeAsync(READ_TIMEOUT_MS * 3);
  expect(onDone).not.toHaveBeenCalled();
});

test('a booking/invoice file (downloaded from WhatsApp first) is not cut at 20 s', async () => {
  getSession.mockResolvedValue(session as never);
  mockFetch.mockImplementation(never);
  const onDone = jest.fn();
  void call({ path: routePath(routes.threadsMediaM1) }).then(onDone, onDone);
  await jest.advanceTimersByTimeAsync(READ_TIMEOUT_MS * 3);
  expect(onDone).not.toHaveBeenCalled();
  expect(connectivity.reportFailure).not.toHaveBeenCalled();
});
