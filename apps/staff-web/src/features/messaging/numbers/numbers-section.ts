import type { SettingsPageSection } from '@/components/settings/section-id';
import { matchesText } from '@/components/settings/search/settings-search';
import { t } from '@ab/web-kit';

export const NUMBERS_SECTION: SettingsPageSection = { id: 'numbers', label: t.numbers.title };

export const numbersMatch = (query: string): boolean => {
  const n = t.numbers;
  const words = [n.title, n.intro, n.linkCard, n.import.title, n.parity.title, n.source.title];
  return matchesText([...words, t.metaApps.title, t.metaApps.intro].join(' '), query);
};
