import { createBookPen, useBookStatus } from '@ab/client-core/books';
import { isStudent } from '@ab/client-core/mushaf';
import { useState } from 'react';
import type { BookStageProps } from './BookStage.types';

/** The shared book's frame: whose column shows, and the page to read once a book is open. */
export function useBookStage({ room }: BookStageProps) {
  const status = useBookStatus(room.store);
  const [pen] = useState(() => createBookPen(room.store));
  const { access } = room;
  const { book } = status;
  const student = isStudent(room.store.me.role);
  return {
    pen,
    page: status.page,
    at: access && book && { access, book },
    student,
    watches: !status.leads && !student,
  };
}
