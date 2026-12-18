import type { BookAccess, RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface BookUploadLineProps {
  books: RoomBooks;
  access: BookAccess;
}
