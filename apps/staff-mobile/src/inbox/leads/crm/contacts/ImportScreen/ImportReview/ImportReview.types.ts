import type { CrmImport } from '@ab/shared';

export interface ImportReviewProps {
  job: CrmImport;
  onBack: () => void;
  onRun: () => void;
  busy: boolean;
}
