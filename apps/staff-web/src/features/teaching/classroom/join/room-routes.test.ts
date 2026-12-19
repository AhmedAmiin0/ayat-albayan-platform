import { QueryClient } from '@tanstack/react-query';
import { isRedirect } from '@tanstack/react-router';
import { describe, expect, it, vi } from 'vitest';
import { meQuery } from '@ab/web-kit';
import { Route as ClassroomRoute } from '@/routes/classroom.$lessonId';
import { Route as MeetingRoute } from '@/routes/meeting.$id';

vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: { auth: { getSession: vi.fn() } } }));

// The teacher's reminder opens /classroom/<id>: signed out, she must land back in the room.

interface Ctx {
  context: { queryClient: QueryClient };
  location: { pathname: string; searchStr: string };
}
type BeforeLoad = (ctx: Ctx) => Promise<unknown>;

function signedOut(): QueryClient {
  const client = new QueryClient();
  client.setQueryData(meQuery.queryKey, null);
  return client;
}

async function bounce(guard: unknown, pathname: string, searchStr: string) {
  const beforeLoad = guard as BeforeLoad;
  const ctx = { context: { queryClient: signedOut() }, location: { pathname, searchStr } };
  const thrown: unknown = await beforeLoad(ctx).then(
    () => null,
    (e: unknown) => e,
  );
  return isRedirect(thrown) ? { to: thrown.options.to, search: thrown.options.search } : null;
}

describe('a room link opened signed out', () => {
  it.each([
    [
      '/classroom',
      ClassroomRoute.options.beforeLoad,
      '/classroom/96d2e9ca-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
    ],
    ['/meeting', MeetingRoute.options.beforeLoad, '/meeting/0b9f3c2e-1a2b-4c3d-8e4f-5a6b7c8d9e0f'],
  ])('%s carries the page to /login as ?redirect=', async (_name, guard, path) => {
    expect(await bounce(guard, path, '?from=wa')).toEqual({
      to: '/login',
      search: { redirect: `${path}?from=wa` },
    });
  });
});
