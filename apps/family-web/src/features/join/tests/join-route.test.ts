import type { UserRole } from '@ab/catalog';
import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';
import { meQuery } from '@ab/web-kit';
import { routeTree } from '@/routeTree.gen';

const LESSON = '22222222-2222-4222-8222-222222222222';

/** The app's own routes at `path` for a login of `role` (null: signed out); where it lands. */
async function land(path: string, role: UserRole | null) {
  const queryClient = new QueryClient();
  const me = role ? { id: 'u1', email: null, role, permissions: [] } : null;
  queryClient.setQueryData(meQuery.queryKey, me);
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createRouter({ routeTree, history, context: { queryClient } });
  await router.load();
  return router.state.location;
}

describe('/join/<lesson> in the app’s route tree', () => {
  it('signed out: /login?redirect=%2Flesson%2F<id>, a same-origin path only', async () => {
    const at = await land(`/join/${LESSON}`, null);
    expect(at.pathname).toBe('/login');
    expect(at.searchStr).toBe(`?redirect=%2Flesson%2F${LESSON}`);
  });

  it('a family login lands on /lesson/<id> with no student in the query', async () => {
    const at = await land(`/join/${LESSON}`, 'guardian');
    expect(at.pathname).toBe(`/lesson/${LESSON}`);
    expect(at.search).toEqual({ studentId: '' });
  });
});
