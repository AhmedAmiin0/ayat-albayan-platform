import type { StoredPageMark } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

/** Who reads a lesson's marked pages: every student's, a family's own, or nobody. */
export type PageReader =
  | { kind: 'all' }
  | { kind: 'family'; studentIds: string[] }
  | { kind: 'forbidden' }
  | { kind: 'not_found' };

/** Whose lesson it is: its teacher and its students. */
export interface MarkedLesson {
  teacher_id: string;
  student_ids: readonly string[];
}

export interface ReaderCheck {
  admin: boolean;
  /** The caller's teachers row; null when the login has none. */
  teacherId: string | null;
  lesson: MarkedLesson;
  /** A family login's students; null for staff. */
  family: readonly string[] | null;
}

export interface BookPagesCall {
  user: AuthUser;
  lessonId: string;
}

/** The book of a stored mark, as far as signing its page needs. */
export interface MarkedBook {
  id: string;
  title: string;
  /** The version the mark was put on. */
  version: string;
  /** Set only while that version is the book's ready one, so its pages are there to sign. */
  filesPath: string | null;
  pageCount: number;
}

/** One book version's marked pages, each with its marks in the order put. */
export interface MarkedGroup {
  book: MarkedBook;
  pages: Map<number, StoredPageMark[]>;
}
