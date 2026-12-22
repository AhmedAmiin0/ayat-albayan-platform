import type { BookPagesRequest, BookTextRequest } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

export interface RoomListCall {
  user: AuthUser;
  lessonId: string;
  /** The client shows typed books too (`typed=1`). */
  typed: boolean;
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
