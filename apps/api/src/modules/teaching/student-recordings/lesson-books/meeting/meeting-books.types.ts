import type { BookPagesRequest, BookTextRequest, LessonRoomBook } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import type { MeetingRow } from '@/modules/teaching/classroom';
import type {
  LibraryBook,
  RoomKinds,
} from '@/modules/teaching/student-recordings/lesson-books/store';

export interface MeetingListCall {
  user: AuthUser;
  meetingId: string;
  /** The client shows typed books too (`typed=1`). */
  typed: boolean;
}

export interface MeetingTextCall {
  meetingId: string;
  bookId: string;
  body: BookTextRequest;
}

export interface MeetingPagesCall extends MeetingTextCall {
  body: BookPagesRequest;
}

/** Whoever leads the meeting, as their list depends on it (the table of docs/82 §3). */
export interface MeetingLeader {
  admin: boolean;
  /** Their teachers row; null for a login without one. */
  teacherId: string | null;
  created: boolean;
}

export interface MeetingShelf {
  leader: MeetingLeader;
  /** Every ready, switched-on library book. */
  library: readonly LibraryBook[];
  /** What the leader's teacher record may open, their own books included. */
  open: readonly LessonRoomBook[];
}

export interface ShelfRead {
  meeting: Pick<MeetingRow, 'created_by'>;
  user: AuthUser;
  kinds: RoomKinds;
}
