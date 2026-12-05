import type { TileSlots } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface StageScreenProps extends TileSlots {
  screen: TileView;
  /** Everyone else, shown as a small picture-in-picture strip while maximised. */
  strip: TileView[];
}
