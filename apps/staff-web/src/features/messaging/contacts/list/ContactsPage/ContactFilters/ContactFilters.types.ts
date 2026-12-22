import type { CrmContactFilters, CrmTag } from '@ab/shared';

export interface ContactFiltersProps {
  filters: CrmContactFilters;
  tags: readonly CrmTag[];
  onPatch: (patch: Partial<CrmContactFilters>) => void;
}

/** One filter menu of the board: its name, the value now and its choices. */
export interface FilterMenu {
  key: 'tag' | 'channel' | 'stage' | 'owner';
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
}
