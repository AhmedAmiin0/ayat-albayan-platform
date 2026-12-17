import type { ExpiryDays } from './expiry.types';

const DAY_MS = 86_400_000;
/** Smallest first: the alert names the nearest step the token is within. */
const STEPS: readonly ExpiryDays[] = [1, 3, 14];

/**
 * The step a token expiring at `expiresAt` is within on the server clock `now`; null when it
 * never expires (null), has already expired, or has more than 14 days left.
 */
export function expiryThreshold(expiresAt: string | null, now: Date): ExpiryDays | null {
  const left = (Date.parse(expiresAt ?? '') - now.getTime()) / DAY_MS;
  const live = Number.isFinite(left) && left > 0;
  return (live ? STEPS.find((days) => left <= days) : undefined) ?? null;
}
