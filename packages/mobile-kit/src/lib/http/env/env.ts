import { parsePublicEnv } from '@ab/client-core';
import { mobileEnvSchema } from './env.schemas';

/** Each EXPO_PUBLIC_* value is read by its full name: the build inlines only static reads. */
const build: Readonly<Record<string, unknown>> = {
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_FAMILY_WEB_URL: process.env.EXPO_PUBLIC_FAMILY_WEB_URL,
};

export const env = parsePublicEnv(mobileEnvSchema, build);
