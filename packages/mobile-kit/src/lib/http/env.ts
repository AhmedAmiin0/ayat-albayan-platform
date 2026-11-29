import { z } from 'zod';

const optional = z.string().optional();

/** Each EXPO_PUBLIC_* stays a literal `process.env.X` read: the bundler inlines only those. */
const read = (raw: unknown, fallback: string): string => optional.parse(raw) ?? fallback;

/** Public config only (EXPO_PUBLIC_* is inlined at build time). */
export const env = {
  supabaseUrl: read(process.env.EXPO_PUBLIC_SUPABASE_URL, 'http://127.0.0.1:54321'),
  supabaseAnonKey: read(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, ''),
  apiUrl: read(process.env.EXPO_PUBLIC_API_URL, 'http://localhost:3000'),
};
