import { z } from 'zod';

export const roomServerSchema = z.enum(['cloud', 'local', 'agora']);

/** The two LiveKit servers: a room that left Agora is on one of them. */
export const livekitServerSchema = roomServerSchema.exclude(['agora']);

/** What room_servers keeps of where a room opened (migration 20261229000710). */
export const roomOpeningSchema = z.object({
  opened_on: roomServerSchema,
  /** The project of Agora it opened in; null = it opened on LiveKit. */
  agora_app_id: z.string().nullable(),
});

/** The one row of room_server_state (migration 20261229000700). */
export const roomServerStateSchema = z.object({
  server: roomServerSchema.nullable(),
  pinned_at: z.string().nullable(),
  /** Participant minutes on LiveKit Cloud this UTC month, open stays included. */
  used_minutes: z.number(),
  /** Rooms opened on LiveKit Cloud but no webhook ever came: the hours are not being counted. */
  unheard: z.boolean(),
});

/**
 * What one server said about a room: someone or nobody inside, no such room (not_found), the call
 * refused (another status below 500: a wrong key, the plan spent), or no answer (5xx, timeout,
 * network).
 */
export const probeSchema = z.enum(['someone', 'nobody', 'absent', 'refused', 'unknown']);
