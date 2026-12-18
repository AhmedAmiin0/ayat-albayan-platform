import { z } from 'zod';

const seconds = z.number().min(0).max(86_400);

/** What the player page posts back (youtube-page.ts); `s` is the IFrame API's player state. */
export const youtubeBridgeMessage = z.discriminatedUnion('e', [
  z.object({ e: z.literal('ready') }),
  z.object({ e: z.literal('time'), s: z.number().int(), t: seconds }),
  z.object({ e: z.literal('state'), s: z.number().int(), t: seconds }),
  z.object({ e: z.literal('error'), c: z.number().int() }),
]);
export type YouTubeBridgeMessage = z.infer<typeof youtubeBridgeMessage>;
