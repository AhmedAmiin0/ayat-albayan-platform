import { agoraPersonSchema } from '@ab/schedule';

/** One admission to a room on Agora (agora_seats, migration 20261229000710). */
export const seatSchema = agoraPersonSchema.extend({
  /** From agora_seats, so any text the API stored; a room is `lesson-<id>` or `meeting-<id>`. */
  room: agoraPersonSchema.shape.identity,
  removed_at: agoraPersonSchema.shape.identity.nullable(),
});
