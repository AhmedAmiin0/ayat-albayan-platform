import type { ReportContent, SegmentKind } from '@ab/shared';

export interface JuzPartsProps {
  /** Prefix of the rows' radio group names, unique on the page. */
  name: string;
  kind: SegmentKind;
  content: ReportContent;
  setContent: (change: (c: ReportContent) => ReportContent) => void;
}
