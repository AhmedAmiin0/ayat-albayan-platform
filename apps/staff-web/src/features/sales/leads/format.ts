import { currentServerNow } from '@ab/client-core';
import { intlLocale } from '@ab/core';
import type { Clock } from '@ab/web-kit';
import { dateAndClock, viewerZone, locale } from '@ab/web-kit';

export { formatDate } from '@/lib/time/format-date';

// Display helpers for the inbox. DB times are UTC; these render in the viewer's zone (rule 6).
// `nu-latn` (in intlLocale): Western digits everywhere (docs/07 §2 Numerals), either language.
const LOCALE = intlLocale(locale);
const DATE_ONLY = { dateStyle: 'medium' } as const;
const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatDateTime(iso: string | null, clock: Clock): string {
  return iso ? dateAndClock(new Date(iso), { ...clock, tz: viewerZone() }, DATE_ONLY) : '—';
}

/** Minutes under an hour, hours under a day. */
export function formatAge(iso: string, now: Date = currentServerNow()): string {
  const ms = now.getTime() - new Date(iso).getTime();
  if (ms < HOUR) return relative.format(-Math.floor(ms / MINUTE), 'minute');
  if (ms < DAY) return relative.format(-Math.floor(ms / HOUR), 'hour');
  return relative.format(-Math.floor(ms / DAY), 'day');
}
