import { t } from '@ab/web-kit/lib/i18n/i18n';

export const CITY: Record<string, string | undefined> = t.tz;

/** City for a sentence, or undefined for a zone without a label. */
export const tzCity = (id: string): string | undefined => CITY[id];
