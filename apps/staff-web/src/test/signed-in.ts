import type { Permission } from '@ab/catalog';
import { QueryClient } from '@tanstack/react-query';
import { type Me, meQuery } from '@ab/web-kit';

/** A client whose signed-in staff member holds exactly these permissions. */
export function signedIn(...permissions: Permission[]): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const me: Me = { id: 'u-1', email: 'staff@example.test', role: 'assistant', permissions };
  client.setQueryData(meQuery.queryKey, me);
  return client;
}
