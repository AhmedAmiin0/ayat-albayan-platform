import { describe, expect, it, vi } from 'vitest';
import { DbTimeoutError } from '@/common/db/db-timeout';
import { type FetchLike, rowsFetch, timedFetch } from './db-fetch';

const BASE = 'http://db.test';
const ok = () => new Response('[]', { status: 200 });

/** A fetch that answers after `ms`, or rejects with the signal's reason when aborted first. */
function slowFetch(ms: number) {
  return vi.fn(
    (_url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        const timer = setTimeout(() => resolve(ok()), ms);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new DOMException('This operation was aborted', 'AbortError'));
        });
      }),
  );
}

describe('timedFetch (every database call gets a deadline)', () => {
  it('a fast database call passes untouched', async () => {
    const base = slowFetch(1);
    const res = await timedFetch({ ms: 200, base })(`${BASE}/rest/v1/roles?select=id`);
    expect(res.status).toBe(200);
  });

  it('a stalled database call fails fast with the typed error', async () => {
    const base = slowFetch(10_000);
    const started = Date.now();
    const call = timedFetch({ ms: 20, base })(`${BASE}/rest/v1/rpc/slow`, { method: 'POST' });
    await expect(call).rejects.toBeInstanceOf(DbTimeoutError);
    expect(Date.now() - started).toBeLessThan(2_000);
  });

  it('auth calls get the deadline too; storage transfers (big files) never do', async () => {
    const base = slowFetch(10_000);
    const fetch = timedFetch({ ms: 20, base });
    await expect(fetch(`${BASE}/auth/v1/admin/users`)).rejects.toBeInstanceOf(DbTimeoutError);
    const upload = fetch(new URL(`${BASE}/storage/v1/object/reports/a.pdf`));
    const settled = await Promise.race([
      upload.then(() => 'done'),
      new Promise((r) => setTimeout(() => r('still going'), 60)),
    ]);
    expect(settled).toBe('still going');
  });

  it('a Request object is timed like a URL', async () => {
    const base = slowFetch(10_000);
    const call = timedFetch({ ms: 20, base })(new Request(`${BASE}/rest/v1/roles`));
    await expect(call).rejects.toBeInstanceOf(DbTimeoutError);
  });

  it('a caller’s own abort stays the caller’s (not a timeout)', async () => {
    const base = slowFetch(10_000);
    const own = new AbortController();
    const call = timedFetch({ ms: 5_000, base })(`${BASE}/rest/v1/roles`, { signal: own.signal });
    own.abort();
    await expect(call).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('a network error passes through unchanged', async () => {
    const base = vi.fn(() => Promise.reject(new TypeError('fetch failed')));
    await expect(timedFetch({ ms: 50, base })(`${BASE}/rest/v1/roles`)).rejects.toThrow(
      'fetch failed',
    );
  });
});

describe('rowsFetch (SUPABASE_ROWS_URL: the api asks rows and sign-in at an inner address)', () => {
  const INNER = 'http://db:8000';
  /** A fetch that answers at once and keeps what it was asked. */
  const recorder = () => {
    const sent: Request[] = [];
    const base: FetchLike = (input, init) => {
      sent.push(new Request(input, init));
      return Promise.resolve(ok());
    };
    return { sent, base };
  };

  it.each([
    ['a string', (url: string) => url],
    ['a URL', (url: string) => new URL(url)],
    ['a Request', (url: string) => new Request(url)],
  ])('swaps the address only, given %s', async (_kind, as) => {
    const { sent, base } = recorder();
    const paths = ['/rest/v1/roles?select=id&name=eq.a%20b', '/auth/v1/admin/users?page=2'];
    const fetch = rowsFetch({ rowsUrl: INNER, base });
    await Promise.all(paths.map((path) => fetch(as(`${BASE}${path}`))));
    expect(sent.map((request) => request.url)).toEqual(paths.map((path) => `${INNER}${path}`));
  });

  it('keeps method, headers and body of an init and of a Request', async () => {
    const init = { method: 'POST', headers: { apikey: 'k' }, body: '{"a":1}' };
    const url = `${BASE}/rest/v1/rpc/f`;
    const inputs: [string | Request, RequestInit?][] = [[url, init], [new Request(url, init)]];
    for (const input of inputs) {
      const { sent, base } = recorder();
      await rowsFetch({ rowsUrl: INNER, base })(...input);
      const [request] = sent;
      expect([request?.url, request?.method]).toEqual([`${INNER}/rest/v1/rpc/f`, 'POST']);
      expect(request?.headers.get('apikey')).toBe('k');
      expect(await request?.text()).toBe('{"a":1}');
    }
  });

  it('a Request given up by its caller is given up at the inner address too', async () => {
    const { sent, base } = recorder();
    const own = new AbortController();
    const asked = new Request(`${BASE}/rest/v1/roles`, { signal: own.signal });
    await rowsFetch({ rowsUrl: INNER, base })(asked);
    own.abort();
    expect(sent[0]?.signal.aborted).toBe(true);
  });

  it('leaves Storage at the public address', async () => {
    const base = vi.fn(() => Promise.resolve(ok()));
    const url = `${BASE}/storage/v1/object/sign/reports/a.pdf`;
    await rowsFetch({ rowsUrl: INNER, base })(url);
    expect(base).toHaveBeenCalledWith(url, undefined);
  });

  it('unset: the very fetch it was given, so the very same input arrives', () => {
    const base = vi.fn();
    expect(rowsFetch({ base })).toBe(base);
  });

  it('the deadline still holds at the inner address', async () => {
    const base = slowFetch(10_000);
    const inner = rowsFetch({ rowsUrl: INNER, base });
    const call = timedFetch({ ms: 20, base: inner })(`${BASE}/rest/v1/roles`);
    await expect(call).rejects.toBeInstanceOf(DbTimeoutError);
    expect(base).toHaveBeenCalledWith(`${INNER}/rest/v1/roles`, expect.anything());
  });
});
