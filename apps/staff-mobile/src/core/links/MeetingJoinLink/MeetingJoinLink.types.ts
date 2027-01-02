import type { StaffMeetingLink } from '@ab/shared';
import type { RoomNotOpenProps } from '@/core/links/RoomNotOpen';

export interface MeetingJoinLinkProps {
  link: StaffMeetingLink;
}

/** In a meeting's words; one that is not open yet may be asked for again. */
export type ClosedRoom = Pick<RoomNotOpenProps, 'text' | 'onRetry'>;

export interface MeetingJoinLinkView {
  /** Signed out, with a link that opens nothing without a sign-in. */
  signIn: boolean;
  /** Why the room is closed now (not open yet, over); null otherwise. */
  closed: ClosedRoom | null;
  /** The meeting's web page once its tab could not open either; null while a way in is opening. */
  failedUrl: string | null;
  goHome: () => void;
}
