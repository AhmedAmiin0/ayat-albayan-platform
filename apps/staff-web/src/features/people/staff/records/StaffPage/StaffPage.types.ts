import type { StaffSearch } from './staff-search.schemas';

export interface StaffPageProps {
  search: StaffSearch;
  onSearch: (next: StaffSearch) => void;
  /** Opens somebody’s file. */
  onOpen: (staffId: string) => void;
}

/** A filter as a control hands it over; an empty one is taken off. */
export type FilterPatch = Partial<Record<Exclude<keyof StaffSearch, 'after'>, string | undefined>>;
