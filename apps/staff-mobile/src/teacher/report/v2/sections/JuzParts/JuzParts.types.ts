import type { ReportJuzPart, SegmentKind } from '@ab/shared';
import type { V2EntryState } from '@/teacher/report/v2/hooks/use-v2-entry';

export interface JuzPartsProps {
  s: V2EntryState;
  kind: SegmentKind;
}

/** One juz part of a track: its index in content.juzParts and its juz number-and-name label. */
export interface JuzPartView {
  index: number;
  part: ReportJuzPart;
  label: string;
}
