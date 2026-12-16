const DAY_MS = 86_400_000;

/** docs/71 Part 4: a cached price list is kept 30 days; a key still in use is printed again. */
export const CACHE_DAYS = 30;

/** Strictly older than 30 days; an unreadable time is kept rather than deleted on a guess. */
export function isStaleCache(modifiedAt: string, now: Date): boolean {
  return now.getTime() - Date.parse(modifiedAt) > CACHE_DAYS * DAY_MS;
}
