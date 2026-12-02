import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { meQuery, useIsAdmin } from './use-permissions';

const clients: QueryClient[] = [];
afterEach(() => clients.splice(0).forEach((c) => c.clear()));

function withMe(me: unknown) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  clients.push(client);
  if (me !== undefined) client.setQueryData(meQuery().queryKey, me);
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

test.each([
  [{ role: 'admin', permissions: [] }, true],
  [{ role: 'teacher', permissions: [] }, false],
  [{ role: 7 }, false],
  [null, false],
])('useIsAdmin reads the base role of /auth/me %#', async (me, admin) => {
  const hook = await renderHook(() => useIsAdmin(), { wrapper: withMe(me) });
  expect(hook.result.current).toBe(admin);
});
