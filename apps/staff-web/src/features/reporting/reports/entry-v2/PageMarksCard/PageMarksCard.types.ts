import type { ReportEntryV2State } from '@/features/reporting/reports/entry-v2/use-report-entry-v2';

export interface PageMarksCardProps {
  s: ReportEntryV2State;
}

/** One kept line: a book page, or a typed book's word (docs/74 Phase 2). */
export interface PageLineView {
  key: string;
  text: string;
  removeLabel: string;
  remove: () => void;
}

export interface PageMarksCardView {
  lines: PageLineView[];
}
