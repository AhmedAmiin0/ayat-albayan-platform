import { z } from 'zod';
import { crmLiveJoined } from '../contacts/crm-contacts-live';
import { crmBroadcastsKeys as keys } from './crm-broadcasts.keys';

/**
 * Sent on the staff inbox topic with each broadcast.updated (crm_broadcast_tell, migration
 * 20270102000130): `{ kind, payload: { broadcast_id } }`, ids only.
 */
export const CRM_BROADCASTS_LIVE_EVENT = 'crm_broadcasts_changed';

const liveSchema = z.object({
  kind: z.literal('broadcast.updated'),
  payload: z.looseObject({ broadcast_id: z.uuid() }),
});

/** The campaign reads an event makes stale; a malformed payload refreshes nothing. */
export function crmBroadcastsStaleKeys(payload: unknown): (readonly unknown[])[] {
  if (crmLiveJoined(payload)) return [keys.all()];
  const event = liveSchema.safeParse(payload);
  if (!event.success) return [];
  const id = event.data.payload.broadcast_id;
  return [keys.lists(), keys.one(id), keys.people(id)];
}
