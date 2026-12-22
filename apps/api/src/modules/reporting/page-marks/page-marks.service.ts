import type { LessonPageMarksList, SavePageMarks, SavedPageMarks } from '@ab/shared';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { isAdmin } from '@/common/auth/roles';
import { httpError, notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import { BookTextsRepo } from '@/modules/teaching/student-recordings/lesson-books/store';
import { toPageMarksList } from './page-marks.mapper';
import { PageMarksRepo } from './page-marks.repo';
import {
  bookRefusal,
  booksOf,
  dedupePageMarks,
  mayReadPageMarks,
  refusalStatus,
  saveRefusal,
  storedWordRefs,
  wordRefs,
  wordRefusal,
} from './page-marks.rules';
import type { PageMarksCall, PageMarksLesson } from './page-marks.types';

const lessonNotFound = (): never => {
  throw notFound('lesson_not_found');
};

/**
 * docs/74 «Report»: the lesson teacher saves the room's book marks in one batch
 * (save_page_marks also enqueues lesson.page_marks.saved); the report form reads them back.
 */
@Injectable()
export class PageMarksService {
  constructor(
    private readonly repo: PageMarksRepo,
    private readonly teachers: TeachersRepo,
    private readonly texts: BookTextsRepo,
  ) {}

  /**
   * 404 lesson_not_found, 403 not_lesson_teacher, 400 student_not_on_lesson, book_not_open or
   * mark_off_text (a word its typed version does not hold).
   */
  async save(call: PageMarksCall & { body: SavePageMarks }): Promise<SavedPageMarks> {
    const { lesson, teacherId } = await this.load(call);
    const studentId = call.body.student_id;
    const marks = dedupePageMarks(call.body.marks);
    const books = booksOf(marks);
    const refusal =
      saveRefusal({ lesson, teacherId, studentId }) ??
      bookRefusal(books, await this.repo.openBooks(lesson.teacher_id, books)) ??
      wordRefusal(marks, await this.texts.texts(wordRefs(marks)));
    if (refusal) throw httpError(refusalStatus(refusal), refusal);
    const by = call.user.id;
    return this.repo.save({
      key: call.body.idempotency_key,
      lessonId: call.lessonId,
      studentId,
      by,
      marks,
    });
  }

  /** 404 lesson_not_found, 403 for anyone but the lesson teacher or an admin. */
  async list(call: PageMarksCall): Promise<LessonPageMarksList> {
    const { lesson, teacherId } = await this.load(call);
    if (!mayReadPageMarks({ admin: isAdmin(call.user), teacherId, lesson })) {
      throw new ForbiddenException();
    }
    const rows = await this.repo.list(call.lessonId);
    return toPageMarksList(rows, await this.texts.texts(storedWordRefs(rows)));
  }

  private async load(
    call: PageMarksCall,
  ): Promise<{ lesson: PageMarksLesson; teacherId: string | null }> {
    const [teacherId, lesson] = await Promise.all([
      this.teachers.idByProfile(call.user.id),
      this.repo.lessonOf(call.lessonId),
    ]);
    return { lesson: lesson ?? lessonNotFound(), teacherId };
  }
}
