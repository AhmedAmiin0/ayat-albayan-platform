import type { PageLineRef } from '@ab/client-core';
import type { ReportEntryV2State } from '@/features/reporting/reports/entry-v2/use-report-entry-v2';

export interface PageMarksCardProps {
  s: ReportEntryV2State;
}

export interface PageLineView extends PageLineRef {
  key: string;
  text: string;
  removeLabel: string;
}

export interface PageMarksCardView {
  lines: PageLineView[];
  remove: (ref: PageLineRef) => void;
}
