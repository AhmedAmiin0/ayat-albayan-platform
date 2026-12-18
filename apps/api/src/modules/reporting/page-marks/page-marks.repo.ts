import type { LessonPageMarksList, SavedPageMarks } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import { toPageMarksList, toSavedPageMarks } from './page-marks.mapper';
import type { PageMarksBatch, PageMarksLesson } from './page-marks.types';

/** A lesson's marks of every student stay far below this (PAGE_MARKS_MAX per save). */
const PAGE_LIST_MAX = 3000;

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

  /** The book's title is read even when it is disabled now, so old reports keep it. */
  async list(lessonId: string): Promise<LessonPageMarksList> {
    const data = rows(
      await this.db
        .from('lesson_page_marks')
        .select('student_id, book_id, page, kind, note, lesson_books(title)')
        .eq('lesson_id', lessonId)
        .order('marked_at')
        .range(0, PAGE_LIST_MAX - 1),
    );
    return toPageMarksList(data);
  }
}
