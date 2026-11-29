import type { TranslationsUrl } from '@/features/platform/translations/translations-url.schemas';

export interface TranslationsPageProps {
  search: TranslationsUrl;
  /** Replaces the URL's search (the route keeps history clean with `replace`). */
  onSearch: (next: TranslationsUrl) => void;
}
