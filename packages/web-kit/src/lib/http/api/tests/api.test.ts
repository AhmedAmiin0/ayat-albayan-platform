import { defineRoute, routePath } from '@ab/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, call, publicCall } from '@ab/web-kit/lib/http/api/api';
import { z } from 'zod';

const routes = {
  createStudent: defineRoute({
    method: 'POST',
    path: '/students',
    body: z.object({ name: z.string() }),
    response: z.unknown(),
  }),
  students: defineRoute({ method: 'GET', path: '/students', response: z.unknown() }),
  settings: defineRoute({ method: 'GET', path: '/settings', response: z.unknown() }),
  removeStudent: defineRoute({
    method: 'DELETE',
    path: '/students/:id',
    params: z.object({ id: z.string() }),
    response: 'empty',
  }),
  publicX: defineRoute({ method: 'PUT', path: '/public/x', response: z.unknown() }),
};

vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: 'tok' } } }) },
  },
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function lastCall(): [string, RequestInit] {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) throw new Error('fetch not called');
  return [new Request(call[0]).url, call[1] ?? {}];
}

describe('the kit call', () => {
  it('POSTs JSON with the bearer token and parses the reply', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 's1' }), { status: 201 }));
    await expect(call({ route: routes.createStudent, body: { name: 'سهيلة' } })).resolves.toEqual({
      id: 's1',
    });
    const [url, init] = lastCall();
    const headers = new Headers(init.headers);
    expect(url).toBe('http://api.test/students');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"سهيلة"}');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Authorization')).toBe('Bearer tok');
    expect(headers.get('X-AB-Client')).toBe('web/dev');
  });

  it('tags every request, GETs and caller headers included (docs/26 §2f)', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    await call({ path: routePath(routes.settings), headers: { Accept: 'application/json' } });
    const headers = new Headers(lastCall()[1].headers);
    expect(headers.get('X-AB-Client')).toBe('web/dev');
    expect(headers.get('Accept')).toBe('application/json');
  });

  it('resolves undefined on 204 (DELETE)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(
      call({ route: routes.removeStudent, params: { id: 's1' } }),
    ).resolves.toBeUndefined();
    expect(lastCall()[1].body).toBeUndefined();
  });

  it('throws ApiError carrying the JSON error body (duplicate warning, R-STU-03)', async () => {
    const body = { code: 'duplicate_student', candidates: [{ id: 's1' }] };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status: 409 }));
    const err = await call({ route: routes.students }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, body });
  });

  it('the signed-link client never sends the session token', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 'r1' }), { status: 200 }));
    await publicCall({ method: 'PUT', path: routePath(routes.publicX), body: { a: 1 } });
    const headers = new Headers(lastCall()[1].headers);
    expect(headers.get('Authorization')).toBeNull();
    expect(headers.get('X-AB-Client')).toBe('web/dev');
  });
});
