import { z } from 'zod';

/** Profiles holding a push token; a write-path answer may carry no data, read as none. */
export const pushHolders = z
  .array(z.object({ id: z.string(), push_tokens: z.array(z.string()) }))
  .nullable()
  .transform((holders) => holders ?? []);
