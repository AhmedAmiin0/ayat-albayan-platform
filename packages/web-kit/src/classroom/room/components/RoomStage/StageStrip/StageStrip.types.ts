import type { TileSlots } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface StageStripProps extends TileSlots {
  strip: TileView[];
  /** The family's 160px strip tiles on every width (staff: 128px on phones, 160px from `sm`). */
  wideStrip: boolean;
}
