import { z } from 'zod';

/** An insert … on conflict do nothing returns the row only when it wrote one; no data is none. */
export const raisedRows = z
  .array(z.object({ id: z.string() }))
  .nullable()
  .transform((written) => (written ?? []).length > 0);
