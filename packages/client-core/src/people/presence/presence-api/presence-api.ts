import { presenceRoutes, type StaffPresence } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { PresenceSelfQuery } from './presence-api.types';

const SELF_STALE_MS = 10 * 60_000;

/** GET /presence/me: may this login track itself (presence_enabled)? The setting rarely changes. */
export const presenceSelfQuery = (call: Call): PresenceSelfQuery => ({
  ...routeQuery(call, presenceRoutes.self, {}),
  staleTime: SELF_STALE_MS,
});

/** GET /presence/staff (admin) on one api client; the answer is parsed strictly. */
export function staffPresenceCall(call: Call): () => Promise<StaffPresence> {
  return () => call({ route: presenceRoutes.staff });
}
