import { z } from 'zod';

/**
 * One table: how many rows, a print of all of them in which their order does not count, and the
 * columns they stand under. A counter has no columns.
 */
export const tableDigestSchema = z.object({
  rows: z.int().nonnegative(),
  print: z.string(),
  columns: z.string(),
});

/** `schema.table`, or `sequence schema.name` for a counter, as pg_dump writes the name. */
export const rowsDigestSchema = z.record(z.string(), tableDigestSchema);

export type TableDigest = z.infer<typeof tableDigestSchema>;
export type RowsDigest = z.infer<typeof rowsDigestSchema>;
