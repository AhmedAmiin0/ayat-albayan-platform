import type { CrmContactFilters } from '@ab/shared';

export interface ContactsToolbarProps {
  text: string;
  onText: (text: string) => void;
  onSearch: () => void;
  chip: string;
  onChip: (value: string, filters: CrmContactFilters) => void;
  /** How many sheet filters are set: the filter button says so. */
  setCount: number;
  onFilters: () => void;
  onViews: () => void;
}
