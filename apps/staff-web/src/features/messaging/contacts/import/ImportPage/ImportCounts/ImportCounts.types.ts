import type { CrmImportSummary } from '@ab/shared';

export interface ImportCountsProps {
  title: string;
  summary: CrmImportSummary;
  /** The existing count's label naming what the duplicate rule does or did to those people. */
  existingLabel?: string;
}
