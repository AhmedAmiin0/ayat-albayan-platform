import type { SegmentKind } from '@ab/shared';

export interface TrackNoteProps {
  kind: SegmentKind;
  /** The track's current note; null or empty shows a blank field. */
  value: string | null;
  onChange: (text: string) => void;
}
