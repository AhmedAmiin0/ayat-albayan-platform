import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../../../..';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

const client = () =>
  createApiClient({
    baseUrl: () => 'http://api.test',
    accessToken: async () => 'tok',
    clientTag: () => 'web/dev',
  });

const sent = (): RequestInit => fetchMock.mock.calls.at(-1)?.[1] ?? {};

describe('request as the pair had it', () => {
  it('sends a write with no body, and the caller signal aborts it', async () => {
    fetchMock.mockImplementation(() => new Promise<Response>(() => undefined));
    const abort = new AbortController();
    const report = client().request({
      path: '/activity/session/start',
      method: 'POST',
      signal: abort.signal,
    });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(sent().method).toBe('POST');
    expect(sent().body).toBeUndefined();
    abort.abort();
    await expect(report).rejects.toMatchObject({ name: 'AbortError' });
    expect(sent().signal?.aborted).toBe(true);
  });

  it('hands the caller signal and headers to fetch on a read', async () => {
    fetchMock.mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    const abort = new AbortController();
    await client().request({ path: '/x', signal: abort.signal, headers: { Accept: 'text/plain' } });
    expect(sent().signal).toBe(abort.signal);
    expect(new Headers(sent().headers).get('Accept')).toBe('text/plain');
    expect(new Headers(sent().headers).get('Authorization')).toBe('Bearer tok');
  });

  it('resolves undefined when a read answers 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(client().request({ path: '/x' })).resolves.toBeUndefined();
  });
});
