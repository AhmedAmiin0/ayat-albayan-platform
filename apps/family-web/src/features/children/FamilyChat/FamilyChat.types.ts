import type { RoomJoinResult } from '@ab/schedule';
import type { PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
}

/** An invite's meeting, open over the chat. */
export interface JoinedMeeting {
  join: RoomJoinResult;
  joinAgain: () => Promise<RoomJoinResult>;
}

/** The family chat's opens; the last refusal of each, or null. */
export interface ChatFailures {
  lesson: Error | null;
  meeting: Error | null;
  resource: Error | null;
}
