import { useMushafOpen, type MushafStore } from '../../mushaf';
import type { OpenBook } from '../model';
import { useBookStatus, type BookStore } from '../store';

/** What the leader shares on the stage now: a book, the mushaf page, or nothing. */
export function useStageShown(
  books: BookStore,
  mushaf: MushafStore,
): { book: OpenBook | null; quran: boolean; any: boolean } {
  const { book } = useBookStatus(books);
  const quran = useMushafOpen(mushaf);
  return { book, quran, any: book !== null || quran };
}
