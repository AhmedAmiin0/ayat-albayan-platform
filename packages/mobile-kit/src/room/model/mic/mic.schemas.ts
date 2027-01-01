import { z } from 'zod';

/** A permission answer: `blocked` = «don't ask again», only the device settings can lift it. */
export const mediaAnswer = z.enum(['granted', 'denied', 'blocked']);
export type MediaAnswer = z.infer<typeof mediaAnswer>;

export const mediaRefusal = mediaAnswer.exclude(['granted']);
export type MediaRefusal = z.infer<typeof mediaRefusal>;

export const refusedDevices = z.enum(['mic', 'cam', 'both']);
export type RefusedDevices = z.infer<typeof refusedDevices>;

/** How turning the microphone on or off went; `refused` = the phone's permission said no. */
export const micTurn = z.enum(['done', 'refused', 'failed']);
export type MicTurn = z.infer<typeof micTurn>;

/** Why no one hears this person: not allowed yet, only the settings help, or it did not start. */
export const micProblem = z.enum([...mediaRefusal.options, 'failed']);
export type MicProblem = z.infer<typeof micProblem>;

/** `off`: allowed since, and left off until the person turns it on. */
export const micOffWhy = z.enum([...micProblem.options, 'off']);
export type MicOffWhy = z.infer<typeof micOffWhy>;
