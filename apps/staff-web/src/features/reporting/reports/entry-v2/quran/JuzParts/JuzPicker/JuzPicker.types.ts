import type { ReportContent, SegmentKind } from '@ab/shared';

export interface JuzPickerProps {
  kind: SegmentKind;
  content: ReportContent;
  /** The ticked juz in tap order. */
  onDone: (juz: number[]) => void;
  onClose: () => void;
}

/** One juz in the picker's list. */
export interface JuzChoice {
  juz: number;
  name: string;
  /** The track already has this juz, so it cannot be ticked again. */
  onTrack: boolean;
  on: boolean;
}
