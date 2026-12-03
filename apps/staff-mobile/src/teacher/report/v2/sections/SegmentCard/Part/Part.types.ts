import type { ReportSegment } from '@ab/shared';
import type { SegmentCardProps } from '@/teacher/report/v2/sections/SegmentCard/SegmentCard.types';

export interface PartProps extends SegmentCardProps {
  segment: ReportSegment | null;
  index: number;
  /** A later part of the track: its own meta line under the first. */
  later: boolean;
}
