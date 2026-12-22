import type { CrmContactFilters } from '@ab/shared';

export interface ContactsToolbarProps {
  /** Changes when a view is picked: the search box starts over on that view's text. */
  searchKey: string;
  query: string;
  /** The trimmed text once typing pauses; '' clears the search. */
  onSearch: (q: string) => void;
  chip: string;
  /** The list's filters now: a saved view stays picked only while they are its own. */
  filters: CrmContactFilters;
  onChip: (value: string, filters: CrmContactFilters) => void;
  /** How many sheet filters are set: the filter button says so. */
  setCount: number;
  onFilters: () => void;
  onViews: () => void;
}
