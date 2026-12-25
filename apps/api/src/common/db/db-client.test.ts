import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDb } from './db-client';
import { isDbTimeout } from './db-timeout';

const never = vi.fn(
  (_url: string | URL | Request, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () =>
        reject(new DOMException('aborted', 'AbortError')),
      );
    }),
);

describe('the DB client (supabase-js with the deadline)', () => {
  it('a stalled read returns a DbTimeoutError result once, not retried, not hung', async () => {
    const db = createDb({ url: 'http://db.test', key: 'k', timeoutMs: 20, base: never });
    const { data, error } = await db.from('roles').select('id').limit(1);
    expect(data).toBeNull();
    expect(isDbTimeout(error)).toBe(true);
    expect(never).toHaveBeenCalledTimes(1);
  });

  it('a stalled RPC (a write) fails the same way', async () => {
    const db = createDb({ url: 'http://db.test', key: 'k', timeoutMs: 20, base: never });
    const { error } = await db.rpc('touch_last_seen' as never);
    expect(isDbTimeout(error)).toBe(true);
  });

  it('a fast answer is the data', async () => {
    const fast = vi.fn(
      async () =>
        new Response('[{"id":"r1"}]', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    const db = createDb({ url: 'http://db.test', key: 'k', timeoutMs: 1_000, base: fast });
    const { data, error } = await db.from('roles').select('id');
    expect(error).toBeNull();
    expect(data).toEqual([{ id: 'r1' }]);
  });
});

describe('the DB client with an address of its own for rows', () => {
  const PUBLIC = 'https://db.test';
  const json = { status: 200, headers: { 'content-type': 'application/json' } };
  const answer = vi.fn((input: string | URL | Request) => {
    const signed = '{"signedURL":"/object/sign/x/a?token=t"}';
    return Promise.resolve(
      new Response(new Request(input).url.includes('/storage/') ? signed : '[]', json),
    );
  });
  const open = () =>
    createDb({ url: PUBLIC, key: 'k', rowsUrl: 'http://db:8000', timeoutMs: 1_000, base: answer });
  const asked = () => answer.mock.calls.map(([input]) => new URL(new Request(input).url));
  beforeEach(() => {
    answer.mockClear();
  });

  it('reads rows and sign-in accounts at the inner address', async () => {
    await open().from('roles').select('id').limit(1);
    await open().auth.admin.listUsers();
    const calls = asked().map((url) => `${url.origin}${url.pathname}`);
    expect(calls).toEqual(['http://db:8000/rest/v1/roles', 'http://db:8000/auth/v1/admin/users']);
  });

  it('signs and gives links a family can open: both at the public address', async () => {
    const files = open().storage.from('x');
    expect(files.getPublicUrl('a').data.publicUrl).toMatch(/^https:\/\/db\.test\//);
    const { data } = await files.createSignedUrl('a', 60);
    expect(data?.signedUrl).toMatch(/^https:\/\/db\.test\/storage\/v1\/object\/sign\//);
    expect(asked().map((url) => url.origin)).toEqual([PUBLIC]);
  });
});
