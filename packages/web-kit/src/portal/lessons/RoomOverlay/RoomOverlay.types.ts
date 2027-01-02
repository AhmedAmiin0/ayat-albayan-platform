import type { RoomJoinResult } from '@ab/schedule';
import type { PressMemory } from '@ab/web-kit/classroom/room/livekit/use-room';
import type { RoomLesson } from '@ab/web-kit/portal/lessons/room/room-context.types';

export interface Props {
  join: RoomJoinResult;
  /** Back to the card; without `about` it is also the rejoin. */
  onRejoin: () => void;
  /** The lesson and student the card joined: the top line, the chat, and the room's own rejoin. */
  about?: RoomLesson;
  /** The page's own memory of the last presses, where joining again closes this overlay first. */
  presses?: PressMemory;
}
