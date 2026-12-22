import type { CrmContactRow } from '@ab/shared';

export interface MergeDialogProps {
  /** Exactly the two picked contacts. */
  rows: readonly CrmContactRow[];
  busy: boolean;
  error: string | null;
  onMerge: (keptId: string, mergedId: string) => void;
  onClose: () => void;
}
