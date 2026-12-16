import type { LessonWordMarksList, SaveWordMarksBody, SavedWordMarks } from '@ab/shared';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { isAdmin } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { httpError, notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import { dedupeMarks, mayReadMarks, refusalStatus, saveRefusal } from './word-marks.rules';
import { WordMarksRepo } from './word-marks.repo';
import type { WordMarksCall, WordMarksLesson } from './word-marks.types';

interface LessonAndTeacher {
  lesson: WordMarksLesson;
  teacherId: string | null;
}

/**
 * docs/73: the lesson teacher saves the room's marks in one batch (save_word_marks also enqueues
 * lesson.word_marks.saved); the report form reads them back.
 */
@Injectable()
export class WordMarksService {
  constructor(
    private readonly repo: WordMarksRepo,
    private readonly teachers: TeachersRepo,
  ) {}

  /** 404 lesson_not_found, 403 not_lesson_teacher, 400 student_not_on_lesson. */
  async save(call: WordMarksCall & { body: SaveWordMarksBody }): Promise<SavedWordMarks> {
    const { lesson, teacherId } = await this.load(call);
    const studentId = call.body.student_id;
    const refusal = saveRefusal({ lesson, teacherId, studentId });
    if (refusal) throw httpError(refusalStatus(refusal), refusal);
    return this.repo.save({
      key: call.body.idempotency_key,
      lessonId: call.lessonId,
      studentId,
      by: call.user.id,
      marks: dedupeMarks(call.body.marks),
    });
  }

  /** 404 lesson_not_found, 403 for anyone but the lesson teacher or an admin. */
  async list(call: WordMarksCall): Promise<LessonWordMarksList> {
    const { lesson, teacherId } = await this.load(call);
    if (!mayReadMarks({ admin: isAdmin(call.user), teacherId, lesson })) {
      throw new ForbiddenException();
    }
    return this.repo.list(call.lessonId);
  }

  private async load(call: WordMarksCall): Promise<LessonAndTeacher> {
    const [lesson, teacherId] = await Promise.all([
      this.repo.lessonOf(call.lessonId),
      this.teachers.idByProfile(call.user.id),
    ]);
    if (!lesson) throw notFound('lesson_not_found');
    return { lesson, teacherId };
  }
}
