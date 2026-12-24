import { dateText } from '@ab/time';
import { viewerZone, locale, t } from '@ab/web-kit';

// Month as a word and full year, since numeric medium style can read as another date.
const DAY = { day: 'numeric', month: 'short', year: 'numeric' } as const;

export const feedbackDate = (iso: string): string =>
  dateText(new Date(iso), { tz: viewerZone(), locale }, DAY);

/** Isolated left to right: in an Arabic line the dots would otherwise print after the digits. */
export const keptNumberHint = (masked: string | undefined): string | undefined =>
  masked && t.feedback.contactKept.replace('{masked}', `\u2066${masked}\u2069`);
