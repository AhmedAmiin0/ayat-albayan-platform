import { envHttpUrl } from '@ab/client-core';
import { z } from 'zod';

/** The phone build's public env; an unset value keeps its local fallback. */
export const mobileEnvSchema = z
  .object({
    EXPO_PUBLIC_SUPABASE_URL: envHttpUrl.default('http://127.0.0.1:54321'),
    EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().default(''),
    EXPO_PUBLIC_API_URL: envHttpUrl.default('http://localhost:3000'),
  })
  .transform((raw) => ({
    supabaseUrl: raw.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: raw.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    apiUrl: raw.EXPO_PUBLIC_API_URL,
  }));
