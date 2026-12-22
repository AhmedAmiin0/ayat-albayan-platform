import { z } from 'zod';

/**
 * What the ended screen offers: reopen (the teacher or an admin, while the lesson time runs),
 * retry (anyone else then), rejoin (the room was reopened), none (the lesson time is over).
 */
export const ENDED_OFFERS = ['reopen', 'retry', 'rejoin', 'none'] as const;
export const endedOfferSchema = z.enum(ENDED_OFFERS);
export type EndedOffer = z.infer<typeof endedOfferSchema>;
