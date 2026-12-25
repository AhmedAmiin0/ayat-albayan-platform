import { agoraPersonSchema } from '@ab/schedule';
import { z } from 'zod';

/** One admission to a room on Agora (agora_seats, migration 20261229000710). */
export const seatSchema = agoraPersonSchema.extend({
  room: z.string(),
  removed_at: z.string().nullable(),
});
