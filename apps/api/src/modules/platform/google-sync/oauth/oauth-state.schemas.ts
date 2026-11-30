import { z } from 'zod';

/** The signed body of an OAuth state: admin id, nonce, expiry (epoch ms). */
export const statePayloadSchema = z.object({ u: z.string(), n: z.string(), e: z.number() });
export type StatePayload = z.infer<typeof statePayloadSchema>;
