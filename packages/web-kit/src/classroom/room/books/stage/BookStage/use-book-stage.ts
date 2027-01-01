import { createBookPen, useBookStatus } from '@ab/client-core/books';
import { isStudent } from '@ab/client-core/mushaf';
import { useState } from 'react';
import { BookPageArea } from '@ab/web-kit/classroom/room/books/stage/BookPageArea';
import { TypedPageArea } from '@ab/web-kit/classroom/room/books/stage/TypedPageArea';
import type { BookStageProps } from './BookStage.types';
import { followLineOf, watchLineOf } from './book-stage.helpers';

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
    // A typed book shows verses, a PDF its page image (docs/74 Phase 2).
    Area: book?.typed === true ? TypedPageArea : BookPageArea,
    student,
    followLine: followLineOf(access),
    watches: !status.leads && !student,
    watchLine: watchLineOf(access),
  };
}
