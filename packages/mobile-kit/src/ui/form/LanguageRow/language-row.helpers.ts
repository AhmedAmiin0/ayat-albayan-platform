import type { Locale } from '@ab/core';
import { t } from '../../../lib/i18n/i18n';
import type { chooseLocale } from '../../../lib/i18n/profile-locale';

/** What a switch that did not restart says: nothing, reopen the app (saved), or the error. */
export const NOTE: Record<Awaited<ReturnType<typeof chooseLocale>>, () => string | null> = {
  reloading: () => null,
  restart: () => t.language.restartManually,
  error: () => t.common.error,
};

export const otherLocale = (current: Locale): Locale => (current === 'ar' ? 'en' : 'ar');
