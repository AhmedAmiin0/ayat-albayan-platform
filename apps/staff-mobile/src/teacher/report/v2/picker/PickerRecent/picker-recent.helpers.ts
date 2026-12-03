import { surahName } from '@ab/shared';
import { locale } from '@ab/mobile-kit';

/** The recent surahs as pill items (value = surah number). */
export const recentItems = (recent: readonly number[]) =>
  recent.map((n) => ({ value: String(n), label: surahName(n, locale) }));
