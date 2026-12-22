import type { CrmContactCounts, CrmContactFilters } from '@ab/shared';

export interface ViewTabsProps {
  filters: CrmContactFilters;
  /** The saved view the filters came from; null = a built-in view or changed filters. */
  savedId: string | null;
  counts: CrmContactCounts | undefined;
  onShow: (filters: CrmContactFilters, savedId: string | null) => void;
}

/** Which of the view dialogs is open. */
export type ViewDialog = 'save' | 'rename' | 'delete' | null;
