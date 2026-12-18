import type { RoomTools } from '@ab/web-kit/classroom/flow/use-room-tools';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

export interface SharedStageProps {
  room: RoomController;
  tools: Pick<RoomTools, 'board' | 'share' | 'mushaf' | 'books' | 'video'>;
}
