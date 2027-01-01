import type { Tables } from '@ab/db';
import type { AssignedAudience, BookKind, LessonRoomBook } from '@ab/shared';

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

/** The book kinds a room client shows. */
export type RoomKinds = readonly BookKind[];

/** A ready, switched-on library book with whom it is open to. */
export type LibraryBook = LessonRoomBook & { audience: AssignedAudience };

/** A typed book with the version its text is read at. */
export interface TypedBookRef {
  id: string;
  version: string;
}

/** An own upload the room's sheet shows until it is ready. */
export type OwnPendingRow = Pick<
  Tables<'lesson_books'>,
  'id' | 'title' | 'status' | 'failure_reason'
>;

/** bookApi.failure's texts as the server writes them into failure_reason, by key. */
export type FailureTexts = Readonly<Record<string, string>>;
