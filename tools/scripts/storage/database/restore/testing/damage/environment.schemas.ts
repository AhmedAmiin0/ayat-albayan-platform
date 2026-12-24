import { z } from 'zod';

/** What the check hands to the damages, in the names that the restore scripts read as well. */
export const environmentSchema = z.object({
  WORK: z.string().startsWith('/'),
  // The damages open closed rights and drop rules: never in a database that people work with.
  TARGET_URL: z.literal('postgresql://postgres:postgres@127.0.0.1:54322/postgres'),
  PG_BIN: z.string().default('/usr/lib/postgresql/17/bin'),
});

export type Environment = z.output<typeof environmentSchema>;
