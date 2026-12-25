import type { BookPagesRequest, BookTextRequest } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

export interface RoomListCall {
  user: AuthUser;
  lessonId: string;
  /** The client shows typed books too (`typed=1`). */
  typed: boolean;
}

/** Whose credential it is: their identity in the room it was given for. */
export interface InRoom {
  room: string;
  identity: string;
}

export interface PagesCall {
  lessonId: string;
  bookId: string;
  body: BookPagesRequest;
}

export interface TextCall {
  lessonId: string;
  bookId: string;
  body: BookTextRequest;
}
