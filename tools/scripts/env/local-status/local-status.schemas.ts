import { z } from 'zod';

/** What `pnpm env:local` needs of a local database; the CLI tells more, which is dropped. */
export const localStatusSchema = z.object({
  API_URL: z.string().min(1),
  ANON_KEY: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  SERVICE_ROLE_KEY: z.string().min(1),
  DB_URL: z.string().min(1),
});

export type LocalStatus = z.infer<typeof localStatusSchema>;
