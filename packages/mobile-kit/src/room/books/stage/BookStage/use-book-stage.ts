import { createBookPen, useBookStatus } from '@ab/client-core/books';
import { useState } from 'react';
import type { BookStageProps } from './BookStage.types';

/** One pen per viewer; the open book and page once the room can read its pages. */
export function useBookStage({ room }: BookStageProps) {
  const [pen] = useState(() => createBookPen(room.store));
  const { book, page } = useBookStatus(room.store);
  const { access } = room;
  return { pen, at: book && access ? { access, book, page } : null };
}
