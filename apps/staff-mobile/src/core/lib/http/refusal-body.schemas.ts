import { z } from 'zod';

/** A failed call's body; a field of the wrong shape reads as absent, a bad issue as null. */
export const refusalBodySchema = z.object({
  code: z.string().optional().catch(undefined),
  issues: z.array(z.object({ message: z.string() }).nullable().catch(null)).catch([]),
});
