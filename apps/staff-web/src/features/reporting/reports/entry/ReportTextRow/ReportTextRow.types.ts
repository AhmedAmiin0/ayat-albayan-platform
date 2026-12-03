import type { TextKey } from '@ab/shared';
import type { ReportEntryState } from '@/features/reporting/reports/entry/use-report-entry';

export interface ReportTextRowProps {
  field: TextKey;
  s: ReportEntryState;
}
