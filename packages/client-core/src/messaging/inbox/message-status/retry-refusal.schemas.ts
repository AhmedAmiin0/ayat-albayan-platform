import { z } from 'zod';

/** The texts a refused retry is told with (ar.json / en.json, admin overrides applied). */
export const retryTextsSchema = z.object({
  common: z.object({ error: z.string() }),
  messages: z.object({
    errors: z.object({ expired: z.string(), auto_off: z.string() }),
    retryRefusal: z.object({
      stale: z.string(),
      uncertain_checking: z.string(),
      broadcast_row: z.string(),
    }),
  }),
});
export type RetryTexts = z.infer<typeof retryTextsSchema>;
