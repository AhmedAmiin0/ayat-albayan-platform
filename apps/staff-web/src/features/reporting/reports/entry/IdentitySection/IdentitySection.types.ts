import type { ReportFormEntry, ReportFormResponse } from '@ab/shared';
import type { ReportEntryState } from '@/features/reporting/reports/entry/use-report-entry';

export interface IdentitySectionProps {
  lesson: ReportFormResponse['lesson'];
  entry: ReportFormEntry;
  s: ReportEntryState;
}
