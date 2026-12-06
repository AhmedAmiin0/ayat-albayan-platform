import type { LeadSort } from '@ab/client-core';

export interface LeadSortSelectProps {
  sort: LeadSort;
  /** The picked order; the default order clears both keys. */
  onSort: (sort: { sort: LeadSort['sort']; dir: LeadSort['dir'] }) => void;
}
