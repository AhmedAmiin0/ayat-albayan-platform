import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import type { ShareRequests } from '@ab/web-kit/classroom/share/use-share-requests';

export interface SharedStageProps {
  room: RoomController;
  board: BoardController;
  requests: ShareRequests;
  mushaf: RoomMushaf;
}
