import type { CrmImportRule, CrmImportSummary } from '@ab/shared';

export interface ImportCountsProps {
  title: string;
  summary: CrmImportSummary;
  /** The rule chosen for existing people: the existing count then says what happens to them. */
  rule?: CrmImportRule;
}
