import type { ListUrlState } from '@/lib/list/list-url';

export interface JobApplicantsListProps {
  /** Page, column sort and filters, kept in the route search (R-NFR-08). */
  search: ListUrlState;
  onSearch: (next: ListUrlState) => void;
}
