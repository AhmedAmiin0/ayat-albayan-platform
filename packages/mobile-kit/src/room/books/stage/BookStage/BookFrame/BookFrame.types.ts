import type { BookPen } from '@ab/client-core/books';
import type { ReactNode } from 'react';
import type { RoomBooks } from '../../../room';

export interface BookFrameProps {
  room: RoomBooks;
  pen: BookPen;
  /** The open book's page count, once read. */
  count: number | null;
  /** The page on screen: the PDF page image or the typed verses. */
  children: ReactNode;
}
