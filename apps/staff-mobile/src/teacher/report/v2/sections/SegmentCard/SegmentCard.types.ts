import type { SegmentKind } from '@ab/shared';
import type { V2EntryState } from '@/teacher/report/v2/hooks/use-v2-entry';

export interface SegmentCardProps {
  s: V2EntryState;
  kind: SegmentKind;
  /** Opens the picker on a part (its index in content.segments) or a new one (-1). */
  onOpen: (index: number) => void;
}
