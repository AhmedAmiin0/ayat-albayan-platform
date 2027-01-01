import { useBookPage } from '@ab/client-core/books';
import type { PdfFrameProps } from './PdfFrame.types';

/** The page on screen of the open book; the pages beside it load ahead. */
export function usePdfFrame({ at }: PdfFrameProps) {
  const read = useBookPage(at.access, { book: at.book, page: at.page });
  return { read, count: read.data?.count ?? null };
}
