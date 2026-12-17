import { indicDigits } from '@ab/core';
import { locale } from '@ab/web-kit/lib/i18n/locale';

/** Page, juz and verse numbers as the printed mushaf writes them in the Arabic UI. */
export const mushafNumber = (value: number): string =>
  locale === 'ar' ? indicDigits(value) : String(value);
