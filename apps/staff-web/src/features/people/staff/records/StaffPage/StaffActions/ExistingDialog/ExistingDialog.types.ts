import type { StaffCandidate, StaffImportSkip } from '@ab/shared';

export interface ExistingDialogProps {
  candidates: readonly StaffCandidate[];
  onClose: () => void;
}

/** Whom one request adds, out of the list they were chosen from. */
export interface ImportAsk {
  chosen: readonly StaffCandidate[];
  shown: readonly StaffCandidate[];
}

/** What one request did, with the names read before the list was asked for again. */
export interface ImportOutcome {
  added: number;
  skipped: { key: string; name: string; reason: StaffImportSkip }[];
}
