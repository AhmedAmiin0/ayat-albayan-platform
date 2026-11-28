import { presenceRoutes, type PresenceSelf, type StaffPresence } from '@ab/shared';
import { type Call } from '../../core/http';

/** GET /presence/me on one api client; the answer is parsed strictly. */
export function presenceSelfCall(call: Call): () => Promise<PresenceSelf> {
  return () => call({ route: presenceRoutes.self });
}

/** GET /presence/staff (admin) on one api client; the answer is parsed strictly. */
export function staffPresenceCall(call: Call): () => Promise<StaffPresence> {
  return () => call({ route: presenceRoutes.staff });
}
