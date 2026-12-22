import {
  textKey,
  typedTextsOf,
  type BookTextRef,
  type SavedPageMarks,
  type TypedTexts,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import { toSavedPageMarks } from './page-marks.mapper';
import type { PageMarksBatch, PageMarksLesson } from './page-marks.types';

/** A lesson's marks of every student stay far below this (PAGE_MARKS_MAX per save). */
const PAGE_LIST_MAX = 3000;
const LIST_COLUMNS =
  'student_id, book_id, book_version, page, kind, note, verse, half, word, letter, lesson_books(title)';

/** A key already used by another lesson or student is refused, not replayed as that save. */
const PAGE_SAVE_ERRORS: PgErrorMap = {
  raised: { page_mark_key_reused: () => conflict('page_mark_key_reused') },
};

/** lesson_page_marks through save_page_marks (one transaction with its batch and event). */
@Injectable()
export class PageMarksRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lessonOf(lessonId: string): Promise<PageMarksLesson | null> {
    const res = await this.db
      .from('lessons')
      .select('teacher_id, lesson_students(student_id)')
      .eq('id', lessonId)
      .maybeSingle();
    const lesson = maybe(res);
    if (!lesson) return null;
    const studentIds = lesson.lesson_students.map(({ student_id }) => student_id);
    return { teacher_id: lesson.teacher_id, student_ids: studentIds };
  }

  /** Of these books, the ones the teacher may open now (may_open_book), in one call. */
  async openBooks(teacherId: string, books: readonly string[]): Promise<string[]> {
    const args = { p_teacher: teacherId, p_books: [...books] };
    return rows(await this.db.rpc('open_books_of', args));
  }

  /** A replayed key writes nothing and answers the first save's count (same lesson and student). */
  async save(batch: PageMarksBatch): Promise<SavedPageMarks> {
    const args = {
      p_key: batch.key,
      p_lesson: batch.lessonId,
      p_student: batch.studentId,
      p_by: batch.by,
      p_marks: [...batch.marks],
    };
    return toSavedPageMarks(rows(await this.db.rpc('save_page_marks', args), PAGE_SAVE_ERRORS));
  }

  /**
   * The lesson's stored marks with their book's title, read even when the book is disabled now,
   * so old reports keep it; the service maps them with the typed texts they name.
   */
  async list(lessonId: string): Promise<unknown[]> {
    return rows(
      await this.db
        .from('lesson_page_marks')
        .select(LIST_COLUMNS)
        .eq('lesson_id', lessonId)
        .order('marked_at')
        .range(0, PAGE_LIST_MAX - 1),
    );
  }

  /** The typed book versions the marks name, one bounded read (docs/74 Phase 2). */
  async texts(refs: readonly BookTextRef[]): Promise<TypedTexts> {
    if (refs.length === 0) return new Map();
    const ids = [...new Set(refs.map((r) => r.bookId))];
    const versions = [...new Set(refs.map((r) => r.version))];
    const q = this.db.from('lesson_book_texts').select('book_id, version, body').in('book_id', ids);
    return typedTextsOf(rows(await q.in('version', versions)), new Set(refs.map(textKey)));
  }
}
