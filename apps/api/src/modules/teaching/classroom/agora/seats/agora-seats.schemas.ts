import { agoraPersonSchema } from '@ab/schedule';
import { z } from 'zod';

/** One admission to a room on Agora (agora_seats, migration 20261229000710). */
export const seatSchema = agoraPersonSchema.extend({
  room: z.string(),
  removed_at: z.string().nullable(),
  /** The screen numbers a stop took from it; their tokens may still be good. */
  retired_screens: z.array(z.int()),
});

/** The row of agora_event(), in the form that every other time here has. */
export const seatPlaceSchema = z
  .object({ happened_at: z.iso.datetime({ offset: true }), fresh: z.boolean() })
  .transform(({ happened_at, fresh }) => ({ at: new Date(happened_at).toISOString(), fresh }));
