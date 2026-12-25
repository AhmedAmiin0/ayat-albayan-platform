import type { RoomClient } from '@ab/web-kit';
import type { RoomJoinResult } from '@ab/schedule';

export interface LinkRoomProps {
  join: RoomJoinResult;
  make?: (() => RoomClient) | undefined;
  onRejoin: () => void;
  /** The same join asked again: the room moved to another engine. */
  onMoved: () => void;
}
