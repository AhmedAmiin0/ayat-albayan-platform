import { serverDb, type SupabaseEnv } from '@/config/env/env.supabase';

/**
 * What `createClient` takes in a script run by hand: the server key, at the public address (Storage
 * is not at SUPABASE_ROWS_URL).
 */
export const scriptAccess = (env: SupabaseEnv) => {
  const auth = { persistSession: false, autoRefreshToken: false };
  return [env.SUPABASE_URL, serverDb(env).key, { auth }] as const;
};
