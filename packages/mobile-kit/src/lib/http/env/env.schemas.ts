import { envHttpUrl, FAMILY_WEB_ORIGIN } from '@ab/client-core';
import { z } from 'zod';

const withoutTrailingSlash = (url: string): string => url.replace(/\/+$/, '');

/** The phone build's public env; an unset value keeps its local fallback. */
export const mobileEnvSchema = z
  .object({
    EXPO_PUBLIC_SUPABASE_URL: envHttpUrl.default('http://127.0.0.1:54321'),
    EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().default(''),
    EXPO_PUBLIC_API_URL: envHttpUrl.default('http://localhost:3000'),
    // The family web host serves the shared mushaf files the phones read (docs/73).
    EXPO_PUBLIC_FAMILY_WEB_URL: envHttpUrl.default(FAMILY_WEB_ORIGIN),
  })
  .transform((raw) => ({
    supabaseUrl: raw.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: raw.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    apiUrl: raw.EXPO_PUBLIC_API_URL,
    familyWebUrl: withoutTrailingSlash(raw.EXPO_PUBLIC_FAMILY_WEB_URL),
  }));
