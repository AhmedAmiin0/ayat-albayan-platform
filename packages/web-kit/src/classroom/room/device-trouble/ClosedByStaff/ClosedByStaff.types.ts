import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

export interface ClosedByStaffProps {
  room: Pick<RoomController, 'staffClosed' | 'forgetStaffClosed' | 'toggleMic' | 'toggleCamera'>;
}
