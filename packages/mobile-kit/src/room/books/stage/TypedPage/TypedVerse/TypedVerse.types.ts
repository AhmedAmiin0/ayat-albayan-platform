import type { BookPen } from '@ab/client-core/books';
import type { TextStyle } from 'react-native';
import type { RoomBooks } from '../../../room';

export interface TypedVerseProps {
  room: RoomBooks;
  pen: BookPen;
  verse: { n: number; sadr: string; ajuz: string };
  /** The verse text's style and the verse number's. */
  look: { text: TextStyle; number: TextStyle };
}
