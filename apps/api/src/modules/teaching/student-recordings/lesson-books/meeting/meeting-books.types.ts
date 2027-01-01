import type { BookPagesRequest, BookTextRequest, LessonRoomBook } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import type { LibraryBook } from '@/modules/teaching/student-recordings/lesson-books/store';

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
  userId: string;
  admin: boolean;
  /** Holds books.manage, as the library upload asks; a custom admin role may leave it out. */
  managesLibrary: boolean;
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
