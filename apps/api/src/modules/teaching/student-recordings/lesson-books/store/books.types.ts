import type { Tables } from '@ab/db';
import type { BookKind, TypedBook } from '@ab/shared';

/** A lesson_books row as the API reads it, with the teachers of a «chosen» book. */
export type BookRow = Pick<
  Tables<'lesson_books'>,
  | 'id'
  | 'title'
  | 'kind'
  | 'status'
  | 'failure_reason'
  | 'page_count'
  | 'version'
  | 'audience'
  | 'owner_teacher_id'
  | 'enabled'
  | 'created_at'
  | 'updated_at'
  | 'source_path'
  | 'files_path'
> & { lesson_book_teachers: { teacher_id: string }[] };

/** A new book as «upload-url» writes it, before its PDF is there. */
export interface NewBook {
  id: string;
  title: string;
  version: string;
  sourcePath: string;
  ownerTeacherId: string | null;
  createdBy: string;
}

/** What the room's page call reads of a ready book. */
export interface ReadyBook {
  id: string;
  version: string;
  pageCount: number;
  filesPath: string;
}

/** One version of a typed book. */
export interface BookTextRef {
  bookId: string;
  version: string;
}

/** Typed book texts by `<bookId>:<version>`. */
export type TypedTexts = ReadonlyMap<string, TypedBook>;

/** The book kinds a room client shows. */
export type RoomKinds = readonly BookKind[];

/** A typed book with the version its text is read at. */
export interface TypedBookRef {
  id: string;
  version: string;
}
