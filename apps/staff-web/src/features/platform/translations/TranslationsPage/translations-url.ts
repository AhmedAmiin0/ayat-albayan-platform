import type { TranslationsSearch } from '@/features/platform/translations/translations.api';
import {
  TRANSLATIONS_SEARCH_MAX,
  type TranslationsUrl,
} from '@/features/platform/translations/translations-url.schemas';

/** The API's search for the URL's view; `text` is the search after the typing pause. */
export const apiSearchOf = (url: TranslationsUrl, text: string): TranslationsSearch => ({
  search: text,
  section: url.section ?? '',
  page: url.page ?? 1,
});

/**
 * A new search or section starts on the first page; an empty one leaves the URL. The box shows
 * the URL's `q`, which drops a search over the limit, so typing past it is cut, not emptied.
 */
export const withText = (url: TranslationsUrl, q: string): TranslationsUrl => ({
  ...url,
  q: q.slice(0, TRANSLATIONS_SEARCH_MAX) || undefined,
  page: undefined,
});

export const withSection = (url: TranslationsUrl, section: string): TranslationsUrl => ({
  ...url,
  section: section || undefined,
  page: undefined,
});

/** Page 1 is the default and has no `?page=`. */
export const withPage = (url: TranslationsUrl, page: number): TranslationsUrl => ({
  ...url,
  page: page > 1 ? page : undefined,
});
