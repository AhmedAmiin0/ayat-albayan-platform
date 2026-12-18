import { useBookPage } from '@ab/client-core/books';
import type { BookFrameProps } from './BookFrame.types';

/** The page on screen of the open book; the pages beside it load ahead. */
export function useBookFrame({ at }: BookFrameProps) {
  const read = useBookPage(at.access, { book: at.book, page: at.page });
  return { read, count: read.data?.count ?? null };
}
