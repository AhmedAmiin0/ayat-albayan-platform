import { z } from 'zod';

/** cloud: the LiveKit Cloud project; local: the academy's own server. */
export const roomServerSchema = z.enum(['cloud', 'local']);

export type RoomServer = z.infer<typeof roomServerSchema>;

/**
 * What a server says about a room: people inside, nobody, that it refuses this project (wrong key
 * or spent plan), or nothing (down, or too slow).
 */
export const roomLookSchema = z.enum(['people', 'empty', 'refused', 'silent']);

export type RoomLook = z.infer<typeof roomLookSchema>;

/** The one row of room_server_state (migration 20261229000700, which defines each fact). */
export const roomServerStateSchema = z.object({
  server: roomServerSchema.nullable(),
  /** Participant minutes on LiveKit Cloud this UTC month, open stays included. */
  used_minutes: z.number(),
  /** LiveKit Cloud was handed rooms but no one was ever heard joining: hours are not counted. */
  unheard: z.boolean(),
  /** This person just had a LiveKit Cloud token and nobody got in since. */
  tried: z.boolean(),
  /** Someone else has a LiveKit Cloud token they have not used yet. */
  others_waiting: z.boolean(),
  /** Someone left so recently that their app may still be reconnecting. */
  just_left: z.boolean(),
  /** No token was given and nobody left for longer than a token waits on the device check. */
  quiet: z.boolean(),
});

export type RoomServerState = z.infer<typeof roomServerStateSchema>;
