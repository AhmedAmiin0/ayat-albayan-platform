import { defineRoute } from '@ab/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { call, cookieCall, publicCall } from '@ab/web-kit/lib/http/api';

vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }) } },
}));

const response = z.unknown();
const JOIN = defineRoute({ method: 'POST', path: '/lessons/l/join', response });
const GUEST_JOIN = defineRoute({ method: 'POST', path: '/public/join/t', response });
const REPORT = defineRoute({ method: 'GET', path: '/public/reports/r', response });

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
vi.stubGlobal('fetch', fetchMock);
const engines = () => new Headers(fetchMock.mock.lastCall?.[1].headers).get('x-ab-engines');

describe('the call engines a web page can run', () => {
  beforeEach(() => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response('{}', { status: 200 })));
  });

  it('are named on every request that may join a room, signed in or by a link', async () => {
    await call({ route: JOIN });
    expect(engines()).toBe('agora');
    await publicCall({ route: GUEST_JOIN });
    expect(engines()).toBe('agora');
  });

  it('are not named by the report page, which joins nothing', async () => {
    await cookieCall({ route: REPORT });
    expect(engines()).toBeNull();
  });
});
