import type { TileSlots } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface StageStripProps extends Omit<TileSlots, 'actionFor'> {
  strip: TileView[];
}
