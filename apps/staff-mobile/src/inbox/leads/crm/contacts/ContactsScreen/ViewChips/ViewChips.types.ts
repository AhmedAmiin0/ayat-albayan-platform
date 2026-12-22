import type { CrmContactFilters } from '@ab/shared';

export interface ViewChipsProps {
  /** A built-in view's name, or a saved view's id. */
  value: string;
  /** The list's filters now: a saved view whose filters were changed is no longer picked. */
  filters: CrmContactFilters;
  /** The chip's filters: a built-in view alone, or everything a saved view kept. */
  onPick: (value: string, filters: CrmContactFilters) => void;
}
