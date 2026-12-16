import { z } from 'zod';

/** GET /debug_token: only what the check and the expiry job read. expires_at 0 = never. */
export const debugTokenSchema = z.object({
  data: z.object({
    is_valid: z.boolean(),
    type: z.string().optional(),
    expires_at: z.number().int().min(0).optional(),
    scopes: z.array(z.string()).optional(),
  }),
});
export type DebugToken = z.infer<typeof debugTokenSchema>;

/** GET /{phone_number_id}?fields=status,quality_rating. */
export const phoneStatusSchema = z.object({
  status: z.string().optional(),
  quality_rating: z.string().optional(),
});
