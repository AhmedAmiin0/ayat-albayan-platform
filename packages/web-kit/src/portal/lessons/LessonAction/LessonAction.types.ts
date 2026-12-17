import type { PortalLesson } from '@ab/shared';
import type { RoomJoinResult } from '@ab/schedule';
import type { Clock } from '@ab/web-kit/lib/clock';

export interface Props {
  lesson: PortalLesson;
  studentId: string;
  tz: string;
  now: Date;
  /** Our classroom admitted the student: the card opens the room. */
  onJoined: (join: RoomJoinResult) => void;
  label?: string | undefined;
  /** The live countdown already says when, so no hint until the window opens. */
  counted?: boolean;
}

export interface WaitInput {
  props: Props;
  clock: Clock;
}
