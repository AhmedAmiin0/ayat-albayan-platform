import type { RoomJoinResult } from '@ab/schedule';
import type { RoomContext } from '@ab/web-kit/classroom/flow/room-kit';
import type { JoinPick } from '@ab/web-kit/classroom/entry/saved-choice';

export interface Props {
  join: RoomJoinResult;
  context: RoomContext | null;
  onJoin: (pick: JoinPick) => void;
  /** Back to the page, without joining. */
  onBack?: (() => void) | undefined;
}
