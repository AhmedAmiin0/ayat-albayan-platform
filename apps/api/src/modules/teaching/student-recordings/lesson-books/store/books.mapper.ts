import {
  assignedAudienceSchema,
  lessonBookSchema,
  lessonRoomBookListSchema,
  lessonRoomBookSchema,
  type LessonBook,
  type LessonRoomBookList,
} from '@ab/shared';
import { z } from 'zod';
import type { BookRow, LibraryBook, ReadyBook, TypedBookRef } from './books.types';

const libraryRows = z.array(lessonRoomBookSchema.extend({ audience: assignedAudienceSchema }));

/** A stored row → the library's view; storage paths and queue stamps stay on the server. */
export const toLessonBook = (row: BookRow): LessonBook =>
  lessonBookSchema.parse({
    ...row,
    teacher_ids: row.lesson_book_teachers.map((t) => t.teacher_id),
  });

/** lesson_room_books' rows → the room's list; a row the contract does not take throws. */
export const toRoomBooks = (rows: unknown): LessonRoomBookList =>
  lessonRoomBookListSchema.parse({ books: rows });

/** Library rows as a meeting's sheet reads them; a row the contract does not take throws. */
export const toLibraryBooks = (rows: unknown): LibraryBook[] => libraryRows.parse(rows);

const isOpenable = (row: BookRow): boolean => row.status === 'ready' && row.enabled;

/** A ready, enabled book with its rendered files; null for anything else. */
export function readyBook(row: BookRow): ReadyBook | null {
  const { version, page_count: pageCount, files_path: filesPath } = row;
  const files = version !== null && pageCount !== null && filesPath !== null;
  return isOpenable(row) && files ? { id: row.id, version, pageCount, filesPath } : null;
}

/** A typed book with its version, ready or not (the library reads it before it is on). */
export function typedBookOf(row: BookRow): TypedBookRef | null {
  const { version } = row;
  return row.kind === 'text' && version !== null ? { id: row.id, version } : null;
}

/** A typed book the room may read: ready and enabled; null for anything else. */
export const openTypedBook = (row: BookRow): TypedBookRef | null =>
  isOpenable(row) ? typedBookOf(row) : null;

/**
 * The files of one book version under `root` (<id>/<version>, with the store's marker): written
 * once by the render job, so a key never changes its bytes (docs/74).
 */
export const bookFiles = (root: string) => ({
  page: (n: number): string => `${root}/pages/${n}.jpg`,
  thumb: (n: number): string => `${root}/thumbs/${n}.jpg`,
  manifest: `${root}/manifest.json`,
});

/** <id>/<version>: where a version's source and pages live in the lesson-books bucket. */
export const bookRoot = (id: string, version: string): string => `${id}/${version}`;
export const sourceKey = (id: string, version: string): string =>
  `${bookRoot(id, version)}/source.pdf`;
