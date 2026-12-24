import { z } from 'zod';
import { blankIsUnset, optionalSecret } from '@/config/env/env.blank';
import { issuerList } from './issuers.schemas';
import { rowsUrl } from './rows-url.schemas';

const ownSecret = z.preprocess(blankIsUnset, z.string().min(32).optional());

/** Env only: none of these is an integration key, so no saved value can replace one. */
export const SUPABASE_SHAPE = {
  SUPABASE_URL: z.url(),
  SUPABASE_JWT_SECRET: z.string().min(32).optional(),
  /** Server-only key for the DbModule client (bypasses RLS; Nest guards enforce access). */
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  /**
   * Anon key: re-checks a current password on an isolated client (R-ACC-02..04); unset = the
   * server's own key.
   */
  SUPABASE_ANON_KEY: optionalSecret,
  /** Goes before SUPABASE_SERVICE_ROLE_KEY for the database client; unset = that key. */
  SUPABASE_SECRET_KEY: optionalSecret,
  /** Address of the api's own row and sign-in calls; unset = SUPABASE_URL. Links never use it. */
  SUPABASE_ROWS_URL: z.preprocess(blankIsUnset, rowsUrl.optional()),
  /** Further token issuers beside SUPABASE_URL's own: each may name any role, so only our own. */
  AUTH_ISSUERS: z.preprocess(blankIsUnset, issuerList.optional()),
  /** Signs the kick to the worker; unset = SUPABASE_SERVICE_ROLE_KEY. */
  WORKER_KICK_SECRET: ownSecret,
  /** Signs the Google link's state; unset = SUPABASE_SERVICE_ROLE_KEY. */
  GOOGLE_STATE_SECRET: ownSecret,
};

export const supabaseSchema = z.object(SUPABASE_SHAPE);
export type SupabaseEnv = z.infer<typeof supabaseSchema>;
