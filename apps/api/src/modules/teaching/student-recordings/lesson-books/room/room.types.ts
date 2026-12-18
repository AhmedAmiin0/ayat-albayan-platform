import type { BookPagesRequest } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

export interface RoomListCall {
  user: AuthUser;
  lessonId: string;
}

export interface PagesCall {
  lessonId: string;
  bookId: string;
  body: BookPagesRequest;
}
