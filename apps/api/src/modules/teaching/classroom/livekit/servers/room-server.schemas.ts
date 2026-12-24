import { z } from 'zod';

export const roomServerSchema = z.enum(['cloud', 'local']);

/** The one row of room_server_state (migration 20261229000700). */
export const roomServerStateSchema = z.object({
  server: roomServerSchema.nullable(),
  pinned_at: z.string().nullable(),
  /** Participant minutes on LiveKit Cloud this UTC month, open stays included. */
  used_minutes: z.number(),
  /** Rooms opened on LiveKit Cloud but no webhook ever came: the hours are not being counted. */
  unheard: z.boolean(),
});
