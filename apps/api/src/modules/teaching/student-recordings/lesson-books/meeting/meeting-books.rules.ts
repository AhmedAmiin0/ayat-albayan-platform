import type { LessonRoomBook } from '@ab/shared';
import type {
  BookRow,
  LibraryBook,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import type { MeetingLeader, MeetingShelf } from './meeting-books.types';

// docs/82 §3: which books whoever leads a meeting may open, and which its room may read. Pure.

const idsOf = (books: readonly { id: string }[]): ReadonlySet<string> =>
  new Set(books.map((b) => b.id));

const toRoomBook = ({ audience: _audience, ...book }: LibraryBook): LessonRoomBook => book;

/** The academy's own books this leader may open: an admin all, a teacher as in a lesson. */
function sharedBooks({ leader, library, open }: MeetingShelf): LibraryBook[] {
  const reachable = idsOf(open);
  const mayOpen: Readonly<Record<'admin' | 'teacher' | 'helper', (b: LibraryBook) => boolean>> = {
    admin: () => true,
    teacher: (b) => reachable.has(b.id),
    helper: (b) => b.audience === 'all_teachers',
  };
  const staff = leader.teacherId === null ? 'helper' : 'teacher';
  return library.filter(mayOpen[leader.admin ? 'admin' : staff]);
}

/** A teacher's own PDFs, and only in a meeting they created: nobody else's room may read them. */
function ownBooks({ leader, library, open }: MeetingShelf): LessonRoomBook[] {
  const shared = idsOf(library);
  return leader.created ? open.filter((b) => !shared.has(b.id)) : [];
}

const byNewest = (a: LessonRoomBook, b: LessonRoomBook): number =>
  b.created_at.localeCompare(a.created_at);

export const shelfOf = (shelf: MeetingShelf): LessonRoomBook[] =>
  [...ownBooks(shelf), ...sharedBooks(shelf).map(toRoomBook)].sort(byNewest);

/** An admin who runs the library, without a teacher record, adds to it (docs/81 §7). */
export const addsToLibrary = ({ admin, managesLibrary, teacherId }: MeetingLeader): boolean =>
  admin && managesLibrary && teacherId === null;

/** Would this meeting show an upload: a teacher's own in their meeting, an admin's library one. */
export const uploadsShow = (leader: MeetingLeader): boolean =>
  leader.teacherId === null ? addsToLibrary(leader) : leader.created;

/** A library book in any meeting; a teacher's own only in one that teacher created. */
export const servedIn = (
  book: Pick<BookRow, 'audience' | 'owner_teacher_id'>,
  creatorTeacherId: string | null,
): boolean =>
  book.audience !== 'owner' ||
  (creatorTeacherId !== null && book.owner_teacher_id === creatorTeacherId);
