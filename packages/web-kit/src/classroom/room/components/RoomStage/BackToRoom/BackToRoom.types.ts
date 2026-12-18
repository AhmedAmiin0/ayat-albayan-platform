import type { TileEnlarge } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface BackToRoomProps {
  stage: TileView | null;
  enlarge: TileEnlarge | undefined;
}
