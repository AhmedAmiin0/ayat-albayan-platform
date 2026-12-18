import type { BookMarksSave } from '@ab/client-core/books';
import type { ReactNode } from 'react';

export interface MarksCardProps {
  title: string;
  /** No marks yet: the card says so. */
  empty: boolean;
  /** The list's rows (`li`). */
  children: ReactNode;
  listTestId: string;
  /** The room's marks save (the mushaf's words or the book's rings). */
  save: BookMarksSave;
  saveTestId: string;
}
