import type { SupabaseEnv } from './env.supabase.schemas';
import type { Secrets, ServerDb, SignInEnv } from './env.supabase.types';

const serverKey = (env: SupabaseEnv): string =>
  env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;

export const serverDb = (env: SupabaseEnv): ServerDb => ({
  url: env.SUPABASE_URL,
  key: serverKey(env),
  rowsUrl: env.SUPABASE_ROWS_URL,
});

export const signInEnv = (env: SupabaseEnv): SignInEnv => ({
  supabaseUrl: env.SUPABASE_ROWS_URL ?? env.SUPABASE_URL,
  signInKey: env.SUPABASE_ANON_KEY ?? serverKey(env),
});

// The old one is SUPABASE_SERVICE_ROLE_KEY, never SUPABASE_SECRET_KEY: setting the new key must
// not change a token halfway through a roll, while old and new containers run side by side.
const ownFirst = (env: SupabaseEnv, own: string | undefined): Secrets =>
  own === undefined ? [env.SUPABASE_SERVICE_ROLE_KEY] : [own, env.SUPABASE_SERVICE_ROLE_KEY];

export const kickSecrets = (env: SupabaseEnv): Secrets => ownFirst(env, env.WORKER_KICK_SECRET);

export const googleStateSecrets = (env: SupabaseEnv): Secrets =>
  ownFirst(env, env.GOOGLE_STATE_SECRET);
