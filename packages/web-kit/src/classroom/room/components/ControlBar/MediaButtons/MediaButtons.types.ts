import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

export interface MediaButtonsProps {
  room: Pick<RoomController, 'snap' | 'toggleMic' | 'toggleCamera' | 'turnCamera'>;
  /** Phones: the app's row of round buttons (the family). */
  round: boolean;
}
