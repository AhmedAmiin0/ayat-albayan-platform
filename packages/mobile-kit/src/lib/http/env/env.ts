import { parsePublicEnv } from '@ab/client-core';
import { mobileEnvSchema } from './env.schemas';

function fromBuild(supabaseUrl: unknown, supabaseAnonKey: unknown, apiUrl: unknown) {
  return parsePublicEnv(mobileEnvSchema, {
    EXPO_PUBLIC_SUPABASE_URL: supabaseUrl,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
    EXPO_PUBLIC_API_URL: apiUrl,
  });
}

/** Each EXPO_PUBLIC_* value is read by its full name: the build inlines only static reads. */
export const env = fromBuild(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  process.env.EXPO_PUBLIC_API_URL,
);
