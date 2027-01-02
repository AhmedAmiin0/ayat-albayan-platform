import type { RoomClient } from '@ab/web-kit';
import type { PressMemory } from '@ab/web-kit/room';
import type { RoomJoinResult } from '@ab/schedule';

export interface LinkRoomProps {
  join: RoomJoinResult;
  make?: (() => RoomClient) | undefined;
  onRejoin: () => void;
  /** The page's memory of the last presses, for the room it opens again. */
  presses: PressMemory;
}
