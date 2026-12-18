import type { BandColor, MarkKind } from '@ab/shared';
import { initialBookState } from '../model/book-state';
import type { BookSender, BookState } from '../model/book.types';

export const TEACHER: BookSender = { identity: 'teacher-1', role: 'teacher' };
export const ADMIN: BookSender = { identity: 'admin-1', role: 'admin' };
export const STUDENT: BookSender = { identity: 'student-1', role: 'guest' };
export const GUARDIAN: BookSender = { identity: 'guardian-1', role: 'guardian' };

export const BOOK_ID = '6f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f';
export const OTHER_BOOK_ID = '7a2d3c9f-2e3b-4d4c-8f9a-1b2c3d4e5f60';
export const VERSION = 'a'.repeat(64);
export const MARK_ID = '0b9a8c7d-6e5f-4a3b-8c2d-1e0f9a8b7c6d';
export const OTHER_MARK_ID = '1c0b9d8e-7f6a-4b5c-9d3e-2f1a0b9c8d7e';

interface MarkAt {
  id: string;
  p: number;
  x: number;
  y: number;
  k?: MarkKind;
}

interface BandAt {
  id: string;
  p: number;
  x: number;
  y: number;
  w: number;
  h: number;
  c?: BandColor;
}

/** A book state for tests: `aBookState().opened(3).marked({ id, p: 3, x, y }).build()`. */
export function aBookState(base: BookState = initialBookState()) {
  const next = (patch: Partial<BookState>) => aBookState({ ...base, ...patch });
  const book = base.book ?? { id: BOOK_ID, version: VERSION };
  return {
    opened: (page = base.page, id = BOOK_ID) => next({ book: { id, version: VERSION }, page }),
    studentsAllowed: () => next({ studentPerm: true }),
    marked: ({ id, p, x, y, k = 'mistake' }: MarkAt) =>
      next({ marks: { ...base.marks, [id]: { b: book.id, v: book.version, p, x, y, k } } }),
    banded: ({ id, c = 'yellow', ...at }: BandAt) =>
      next({ bands: { ...base.bands, [id]: { b: book.id, v: book.version, ...at, c } } }),
    noted: (id: string, text: string) => next({ notes: { ...base.notes, [id]: text } }),
    pointed: (who: string, at: { p: number; x: number; y: number; lead?: boolean }) =>
      next({ pointers: { ...base.pointers, [who]: { lead: false, ...at } } }),
    build: (): BookState => base,
  };
}
