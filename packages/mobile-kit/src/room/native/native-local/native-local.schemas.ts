import { z } from 'zod';

/** The side a phone's camera looks to, in the WebRTC fork's words. */
export const facing = z.enum(['user', 'environment']);
export type Facing = z.infer<typeof facing>;
