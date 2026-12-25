import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, type ApiClientOptions } from '../../../..';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

const opts = (over: Partial<ApiClientOptions> = {}): ApiClientOptions => ({
  baseUrl: () => 'http://api.test',
  accessToken: async () => 'tok',
  clientTag: () => 'web/dev',
  ...over,
});

function lastCall(): [string, RequestInit] {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) throw new Error('fetch not called');
  return [String(call[0]), call[1] ?? {}];
}

describe('createApiClient', () => {
  it('POSTs JSON with the bearer token and the client tag, and parses the reply', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 's1' }), { status: 201 }));
    const { request } = createApiClient(opts());
    await expect(
      request({ method: 'POST', path: '/students', body: { name: 'سهيلة' } }),
    ).resolves.toEqual({ id: 's1' });
    const [url, init] = lastCall();
    const headers = new Headers(init.headers);
    expect(url).toBe('http://api.test/students');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"سهيلة"}');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Authorization')).toBe('Bearer tok');
    expect(headers.get('X-AB-Client')).toBe('web/dev');
    // It can fill a MinIO upload slot: older builds without it keep getting Supabase slots.
    expect(headers.get('X-AB-Upload')).toBe('slot-v2');
  });

  it('keeps caller headers and sends no Authorization when signed out', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    const { request } = createApiClient(
      opts({ accessToken: async () => null, clientTag: () => 'mobile/1' }),
    );
    await request({ path: '/settings', headers: { Accept: 'application/json' } });
    const headers = new Headers(lastCall()[1].headers);
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('Authorization')).toBeNull();
    expect(headers.get('X-AB-Client')).toBe('mobile/1');
  });

  it('sends what its app says of itself, and only then', async () => {
    fetchMock.mockImplementation(async () => new Response('{}', { status: 200 }));
    const headersOf = () => Object.fromEntries(new Headers(lastCall()[1].headers));
    await createApiClient(opts()).request({ path: '/x' });
    expect(Object.keys(headersOf()).toSorted()).toEqual([
      'authorization',
      'x-ab-client',
      'x-ab-upload',
    ]);
    await createApiClient(opts({ headers: { 'x-ab-extra': 'one' } })).request({ path: '/x' });
    expect(headersOf()).toMatchObject({ 'x-ab-extra': 'one', 'x-ab-client': 'web/dev' });
  });

  it('reads the base URL on every call', async () => {
    fetchMock.mockImplementation(async () => new Response('{}', { status: 200 }));
    let base = 'http://a';
    const { request } = createApiClient(opts({ baseUrl: () => base }));
    await request({ path: '/x' });
    base = 'http://b';
    await request({ path: '/x' });
    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toEqual(['http://a/x', 'http://b/x']);
  });

  it('resolves undefined on 204 and sends no body without one', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(
      createApiClient(opts()).request({ method: 'DELETE', path: '/students/s1' }),
    ).resolves.toBeUndefined();
    expect(lastCall()[1].body).toBeUndefined();
  });

  it('throws ApiError with the JSON body, the raw text, or null', async () => {
    const { request } = createApiClient(opts());
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ code: 'dup' }), { status: 409 }));
    const json = await request({ path: '/s' }).catch((e: unknown) => e);
    expect(json).toBeInstanceOf(ApiError);
    expect(json).toMatchObject({ status: 409, body: { code: 'dup' }, message: 'API 409' });
    fetchMock.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));
    await expect(request({ path: '/s' })).rejects.toMatchObject({
      status: 502,
      body: 'Bad Gateway',
    });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(request({ path: '/s' })).rejects.toMatchObject({ status: 500, body: null });
  });
});

describe('createApiClient transport', () => {
  it('sends through the injected fetch when one is given (mobile reachability)', async () => {
    const send = vi.fn<NonNullable<ApiClientOptions['fetch']>>();
    send.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const { request } = createApiClient(opts({ fetch: send }));
    await expect(request({ path: '/auth/me' })).resolves.toEqual({ ok: true });
    expect(send).toHaveBeenCalledWith('http://api.test/auth/me', expect.anything());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
