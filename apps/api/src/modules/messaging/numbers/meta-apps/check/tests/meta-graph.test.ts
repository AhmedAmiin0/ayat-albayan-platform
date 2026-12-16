import { describe, expect, it } from 'vitest';
import type { FetchLike } from '@/common/infra/http/failure';
import { MetaGraph } from '@/modules/messaging/numbers/meta-apps/check';

const TOKEN = 'app-token-fake';
const target = { base: 'http://localhost:4010', version: 'v23.0', token: TOKEN };

function graph(answer: (url: URL) => Response | Promise<Response>) {
  const urls: URL[] = [];
  const headers: Headers[] = [];
  const redirects: RequestInit['redirect'][] = [];
  const fetch: FetchLike = async (url, init) => {
    urls.push(new URL(url));
    headers.push(new Headers(init.headers));
    redirects.push(init.redirect);
    return answer(new URL(url));
  };
  const g = new MetaGraph();
  g.fetch = fetch;
  g.timeoutMs = 500;
  return { g, urls, headers, redirects };
}

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const debug = (data: object) => json({ data });

describe('MetaGraph.token: Graph debug_token of the token itself', () => {
  it("asks debug_token at the app's version: the token as input, bearer only", async () => {
    const data = { type: 'SYSTEM_USER', is_valid: true, expires_at: 1_800_000_000, scopes: ['a'] };
    const { g, urls, headers, redirects } = graph(() => debug(data));
    expect(await g.token(target)).toEqual({
      valid: true,
      type: 'SYSTEM_USER',
      expires_at: '2027-01-15T08:00:00.000Z',
      scopes: ['a'],
    });
    expect(urls[0]?.pathname).toBe('/v23.0/debug_token');
    expect(urls[0]?.searchParams.get('input_token')).toBe(TOKEN);
    expect(urls[0]?.searchParams.has('access_token')).toBe(false);
    expect(headers[0]?.get('authorization')).toBe(`Bearer ${TOKEN}`);
    expect(redirects[0]).toBe('error');
  });

  it('expires_at 0 (or absent) is a token that never expires', async () => {
    const { g } = graph(() => debug({ is_valid: true, expires_at: 0 }));
    expect(await g.token(target)).toEqual({
      valid: true,
      type: null,
      expires_at: null,
      scopes: [],
    });
  });

  it('a Graph error, a bad shape or a network failure is null, never a throw', async () => {
    const answers = [
      () => new Response('{"error":{"code":190}}', { status: 400 }),
      () => json({ nope: true }),
      () => Promise.reject(new Error('down')),
    ];
    for (const answer of answers) await expect(graph(answer).g.token(target)).resolves.toBeNull();
  });
});

describe("MetaGraph.phone: one number's status", () => {
  it('reads status and quality_rating of the phone id', async () => {
    const { g, urls, redirects } = graph(() =>
      json({ status: 'CONNECTED', quality_rating: 'GREEN' }),
    );
    const phone = await g.phone({ ...target, phoneNumberId: '1000000001' });
    expect(phone).toEqual({ status: 'CONNECTED', quality_rating: 'GREEN' });
    expect(urls[0]?.pathname).toBe('/v23.0/1000000001');
    expect(urls[0]?.searchParams.get('fields')).toBe('status,quality_rating');
    expect(redirects[0]).toBe('error');
  });

  it('a failure is null', async () => {
    const { g } = graph(() => new Response('{}', { status: 500 }));
    await expect(g.phone({ ...target, phoneNumberId: '1' })).resolves.toBeNull();
  });
});
