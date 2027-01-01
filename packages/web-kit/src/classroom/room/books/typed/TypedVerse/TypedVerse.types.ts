import type { BookPen } from '@ab/client-core/books';
import type { TypedVerse as Verse } from '@ab/shared';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

/** The room and pen a word tap goes to; null for a read-only verse (the library's reader). */
export interface VerseMarking {
  room: RoomBooks;
  pen: BookPen;
}

export interface TypedVerseProps {
  verse: Verse;
  marking: VerseMarking | null;
}
