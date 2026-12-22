import type { CrmContactFilters } from '@ab/shared';

export interface ViewSheetProps {
  open: boolean;
  /** The list's filters now: saving the current view keeps exactly these. */
  filters: CrmContactFilters;
  onClose: () => void;
}
