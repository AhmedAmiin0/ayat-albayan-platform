import type { TranslationsSearch } from '@/features/platform/translations/translations.api';
import type { TranslationsUrl } from '@/features/platform/translations/translations-url.schemas';

/** The API's search for the URL's view; `text` is the search after the typing pause. */
export const apiSearchOf = (url: TranslationsUrl, text: string): TranslationsSearch => ({
  search: text,
  section: url.section ?? '',
  page: url.page ?? 1,
});

/** A new search or section starts on the first page; an empty one leaves the URL. */
export const withText = (url: TranslationsUrl, q: string): TranslationsUrl => ({
  ...url,
  q: q || undefined,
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
