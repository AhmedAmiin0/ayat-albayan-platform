import { dateText } from '@ab/time';
import { locale, viewerZone } from '@ab/web-kit';

const DATE_ONLY = { dateStyle: 'medium' } as const;

/** A day with no time (e.g. an application date: minutes add nothing, and need no zone). */
export function formatDate(iso: string | null): string {
  return iso ? dateText(new Date(iso), { tz: viewerZone(), locale }, DATE_ONLY) : '—';
}
