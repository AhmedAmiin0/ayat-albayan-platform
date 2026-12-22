import type { CrmContactRow } from '@ab/shared';

export interface BulkBarProps {
  picked: readonly CrmContactRow[];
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
