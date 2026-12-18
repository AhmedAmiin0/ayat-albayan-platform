import { usePagePointers, usePageRings } from '@ab/client-core/books';
import type { PageMarksProps } from './PageMarks.types';

export function usePageMarks({ room, box, cursor }: PageMarksProps) {
  return {
    rings: usePageRings(room.store),
    pointers: usePagePointers(room.store),
    box,
    cursor,
  };
}
