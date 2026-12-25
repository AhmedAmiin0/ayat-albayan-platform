import type { RoomJoinResult } from '@ab/schedule';
import type { RoomLesson } from '@ab/web-kit/portal/lessons/room/room-context.types';

export interface Props {
  join: RoomJoinResult;
  /** Back to the card; without `about` it is also the rejoin. */
  onRejoin: () => void;
  /** Without `about`: a new join of the same room, for one that moved to another engine. */
  joinAgain?: (() => Promise<RoomJoinResult>) | undefined;
  /** The lesson and student the card joined: the top line, the chat, and the room's own rejoin. */
  about?: RoomLesson;
}
