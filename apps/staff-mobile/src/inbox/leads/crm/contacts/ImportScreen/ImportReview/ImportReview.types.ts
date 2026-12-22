import type { CrmImport } from '@ab/shared';

export interface ImportReviewProps {
  job: CrmImport;
  /** The duplicate rule picked on the mapping step. */
  rule: string;
  onBack: () => void;
  onRun: () => void;
  busy: boolean;
}
