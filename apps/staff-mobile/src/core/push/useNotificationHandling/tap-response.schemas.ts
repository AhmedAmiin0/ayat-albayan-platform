import { z } from 'zod';

/** The native module hands a tap over as plain JSON: any level may be missing. */
export const tapResponseSchema = z.object({
  notification: z.object({ request: z.object({ content: z.object({ data: z.unknown() }) }) }),
});
