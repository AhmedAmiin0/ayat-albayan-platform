import type { StaffMeetingLink } from '@ab/shared';
import type { LinkFailure } from '@/core/links/link-failure.types';
import type { RoomNotOpenProps } from '@/core/links/RoomNotOpen';
import type { LinkedRoom, RoomEntry } from '@/core/links/use-enter-room.types';

export interface MeetingJoinLinkProps {
  link: StaffMeetingLink;
}

/** The meeting to enter; `error` and `retry` are its link's own read, before any join. */
export type LinkedMeeting = Omit<LinkedRoom, 'kind'> & RoomEntry;

/** In a meeting's words; one that is not open yet may be asked for again. */
export type ClosedRoom = Pick<RoomNotOpenProps, 'text' | 'onRetry'>;

export interface MeetingJoinLinkView {
  /** The meeting's web page. */
  page: string;
  /** Signed out, with a link that opens nothing without a sign-in. */
  signIn: boolean;
  /** Why the room is closed now (not open yet, over); null otherwise. */
  closed: ClosedRoom | null;
  /**
   * The meeting's web page, once its tab could not open either or nobody answered about the
   * meeting; null while a way in is opening.
   */
  failure: LinkFailure | null;
  goHome: () => void;
}
