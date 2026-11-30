import type { Call } from '../../http';
import { pathKey } from '../../keys';
import type { MeQuery } from './me-query.types';

const ME_PATH = '/auth/me';

/**
 * GET /auth/me for every reader of the session (role, permissions, tz, locale): one key, so a
 * refetch or an ['auth'] invalidation reaches each of them.
 */
export const meQueryOptions = (call: Call): MeQuery => ({
  queryKey: pathKey(ME_PATH),
  queryFn: () => call({ path: ME_PATH }),
});
