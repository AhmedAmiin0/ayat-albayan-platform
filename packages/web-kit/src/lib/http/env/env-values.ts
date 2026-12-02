import { z } from 'zod';

/** An optional poll interval in ms: a whole number ≥ 500, else the fallback. */
export function intervalMs(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= 500 ? n : fallback;
}

const ORIGIN = z.url({ protocol: /^https?$/ });

/**
 * An optional other app's origin (no trailing slash): '' when unset or not an http(s) URL, so a
 * build without it keeps every link and redirect off (docs/51 §3).
 */
export function optionalOrigin(raw: string | undefined): string {
  const parsed = ORIGIN.safeParse((raw ?? '').trim());
  return parsed.success ? new URL(parsed.data).origin : '';
}
