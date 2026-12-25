import { hasDigit } from '@ab/core';
import { dateText } from '@ab/time';
import { viewerZone, locale, t } from '@ab/web-kit';
import type { DataTableFilters } from '@/components/data-table/DataTable';

// Month as a word and full year, since numeric medium style can read as another date.
const DAY = { day: 'numeric', month: 'short', year: 'numeric' } as const;

export const feedbackDate = (iso: string): string =>
  dateText(new Date(iso), { tz: viewerZone(), locale }, DAY);

/** Isolated left to right: in an Arabic line the dots would otherwise print after the digits. */
export const keptNumberHint = (masked: string | undefined): string | undefined =>
  masked && t.feedback.contactKept.replace('{masked}', `\u2066${masked}\u2069`);

/**
 * Why a list of answers is empty. The api finds nothing for a teacher who searches the notes by
 * digits, since a hit would tell her a hidden number (docs/71 Part 2).
 */
export function emptyReviews(filters: DataTableFilters['values'], office: boolean): string {
  if (!office && hasDigit(filters['note'] ?? '')) return t.feedback.noMatchByDigits;
  return Object.values(filters).some(Boolean) ? t.feedback.noMatch : t.feedback.empty;
}
