import { z } from 'zod';
import { muteSchema } from '../schemas';

/** The data topic the Agora engine keeps for itself: never handed to the room (docs/81 §4). */
export const ROOM_CONTROL_TOPIC = 'ab-room';

/**
 * Agora has no server mute and tells nobody that their share was allowed, so the moderator's
 * client says it. `to` is an identity; the target checks the sender's role before it obeys.
 */
export const roomControlSchema = z.discriminatedUnion('t', [
  z.object({ t: z.literal('mute'), to: z.string(), source: muteSchema.shape.source }),
  z.object({ t: z.literal('share'), to: z.string(), allow: z.boolean() }),
]);
export type RoomControl = z.infer<typeof roomControlSchema>;
