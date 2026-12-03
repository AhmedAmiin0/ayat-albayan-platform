import type { TileSlots } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface StageOverlayProps extends TileSlots {
  strip: TileView[];
  /** The people strip shows. */
  pip: boolean;
  togglePip: () => void;
}
