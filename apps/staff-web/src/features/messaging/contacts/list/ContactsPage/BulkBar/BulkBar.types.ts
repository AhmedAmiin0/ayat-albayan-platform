import type { CrmContactRow } from '@ab/shared';

export interface BulkBarProps {
  picked: readonly CrmContactRow[];
  /** Says the pick limit is reached; null below it. */
  full: string | null;
  onClear: () => void;
}

/** A bulk answer in words: the done count and each skipped contact with its reason. */
export interface BulkResultView {
  head: string;
  skippedHead: string;
  skipped: readonly { id: string; line: string }[];
}

export interface PickOption {
  value: string;
  label: string;
}
