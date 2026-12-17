import type { AyahMarks, MarkRef } from '@ab/client-core/mushaf';
import type { ReportWordMark } from '@ab/shared';
import type { ReportEntryV2State } from '@/features/reporting/reports/entry-v2/use-report-entry-v2';

export interface WordMarksCardProps {
  s: ReportEntryV2State;
}

export interface AyahGroupView extends AyahMarks {
  key: string;
  title: string;
}

export interface WordMarksCardView {
  groups: AyahGroupView[];
  kindOf: (kind: MarkRef['kind']) => string;
  textOf: (mark: ReportWordMark) => string;
  wordClass: (mark: ReportWordMark) => string;
  removeLabel: (mark: ReportWordMark) => string;
  remove: (ref: MarkRef) => void;
}
