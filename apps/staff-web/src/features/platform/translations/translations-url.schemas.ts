import { z } from 'zod';

/** `?q=&section=&page=`: a reload or Back keeps the view; a bad value is dropped. */
export const translationsUrl = z.object({
  q: z.string().max(80).optional().catch(undefined),
  section: z.string().max(60).optional().catch(undefined),
  page: z.number().int().min(1).optional().catch(undefined),
});
export type TranslationsUrl = z.infer<typeof translationsUrl>;
