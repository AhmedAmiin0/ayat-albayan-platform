import type { RoomClient } from '@ab/web-kit';
import type { RoomJoinResult } from '@ab/schedule';

export interface LinkRoomProps {
  join: RoomJoinResult;
  make?: (() => RoomClient) | undefined;
  onRejoin: () => void;
}
