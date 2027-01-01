import type { BookPen } from '@ab/client-core/books';
import type { WordLocator } from '@ab/shared';
import type { RoomBooks } from '../../../../room';

export interface TypedWordProps {
  room: RoomBooks;
  pen: BookPen;
  at: WordLocator;
  text: string;
}
