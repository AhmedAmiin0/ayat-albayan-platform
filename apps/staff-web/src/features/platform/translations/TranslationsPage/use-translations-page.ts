import type { TranslationKeyRow } from '@ab/i18n';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDebounced } from '@/features/finance/pricing';
import { sectionLabel } from './section-label';
import { translationKeysQuery } from '@/features/platform/translations/translations.api';
import { apiSearchOf, withPage, withSection, withText } from './translations-url';
import type { TranslationsPageProps } from './TranslationsPage.types';

/** The search text waits for a pause in typing before it reaches the API. */
const SEARCH_PAUSE_MS = 300;

export function useTranslationsPage({ search, onSearch }: TranslationsPageProps) {
  const [editing, setEditing] = useState<TranslationKeyRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const q = search.q ?? '';
  const api = apiSearchOf(search, useDebounced(q, SEARCH_PAUSE_MS));
  const keys = useQuery(translationKeysQuery(api));
  const sections = (keys.data?.sections ?? []).map((key) => ({ key, label: sectionLabel(key) }));
  return {
    keys,
    total: keys.data?.total,
    page: api.page,
    editing,
    setEditing,
    notice,
    setNotice,
    filters: {
      q,
      section: api.section,
      sections,
      onText: (next: string) => onSearch(withText(search, next)),
      onSection: (next: string) => onSearch(withSection(search, next)),
    },
    onPage: (next: number) => onSearch(withPage(search, next)),
  };
}
