import type { RoomKit } from '@ab/web-kit/classroom/flow/room-kit';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

export interface RoomNoticesProps {
  room: RoomController;
  inApp: RoomKit['inApp'];
}
