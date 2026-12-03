import { accountRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { pathKey } from '../../../core/keys';
import type { OwnProfileRead } from './own-profile.types';

/** useQuery's options for the login's own profile (R-ACC-01), parsed by its route. */
export const ownProfileQuery = (call: Call): OwnProfileRead => {
  return {
    queryKey: pathKey('/me/profile'),
    queryFn: () => call({ route: accountRoutes.profile }),
    // The photo URL is signed for an hour: read again well before it lapses.
    staleTime: 10 * 60_000,
  };
};
