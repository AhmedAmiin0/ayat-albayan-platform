import {
  envHttpUrl,
  envText,
  INBOX_LIST_REFRESH_MS,
  INBOX_REFRESH_MS,
  THREAD_FULL_MS,
} from '@ab/client-core';
import { z } from 'zod';
import { intervalMs, optionalOrigin } from './env-values';

const optional = z.string().optional();

/**
 * The web build's public env. The optional values keep their old fallbacks when unset or
 * malformed, so a build that lacks one still starts.
 */
export const webEnvSchema = z
  .object({
    VITE_SUPABASE_URL: envHttpUrl,
    VITE_SUPABASE_ANON_KEY: envText,
    VITE_API_URL: envHttpUrl,
    VITE_INBOX_REFRESH_MS: optional,
    VITE_FAMILY_ORIGIN: optional,
    VITE_STAFF_ORIGIN: optional,
  })
  .transform((raw) => ({
    supabaseUrl: raw.VITE_SUPABASE_URL,
    supabaseAnonKey: raw.VITE_SUPABASE_ANON_KEY,
    apiUrl: raw.VITE_API_URL,
    /** The open chat's delta poll; e2e sets 1 s so a status chip shows without a 10 s wait. */
    inboxRefreshMs: intervalMs(raw.VITE_INBOX_REFRESH_MS, INBOX_REFRESH_MS),
    inboxListRefreshMs: intervalMs(raw.VITE_INBOX_REFRESH_MS, INBOX_LIST_REFRESH_MS),
    threadFullRefreshMs: intervalMs(raw.VITE_INBOX_REFRESH_MS, THREAD_FULL_MS),
    /** The staff build: the family web app, where families are sent once it is live. */
    familyOrigin: optionalOrigin(raw.VITE_FAMILY_ORIGIN),
    /** The family build: the staff app, for a staff account's «wrongApp» link. */
    staffOrigin: optionalOrigin(raw.VITE_STAFF_ORIGIN),
  }));
