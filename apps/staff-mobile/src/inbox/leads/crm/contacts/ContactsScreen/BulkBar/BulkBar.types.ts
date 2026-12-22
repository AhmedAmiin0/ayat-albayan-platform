import type { CrmContactRow } from '@ab/shared';

export interface BulkBarProps {
  selected: readonly CrmContactRow[];
  /** The rows on screen now: «select shown» adds or removes only these. */
  shown: readonly CrmContactRow[];
  /** A write landed: the list forgets the picked rows (the result stays shown). */
  onDone: () => void;
  onToggleShown: () => void;
  onClear: () => void;
  onCancel: () => void;
}

/** The bar's actions; each needs its own key (docs/77 contacts plan «Keys»). */
export type BulkKind = 'tag' | 'untag' | 'assign' | 'list' | 'merge';
