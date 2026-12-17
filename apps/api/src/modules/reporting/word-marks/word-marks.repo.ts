import type { LessonWordMarksList, SavedWordMarks } from '@ab/shared/mushaf';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import { toSaved, toWordMarksList } from './word-marks.mapper';
import type { WordMarksBatch, WordMarksLesson } from './word-marks.types';

/** Every student's marks of one lesson stay far below this (WORD_MARKS_MAX per save). */
const LIST_MAX = 3000;

/** A key already used by another lesson or student is refused, not replayed as that save. */
const SAVE_ERRORS: PgErrorMap = {
  raised: { word_mark_key_reused: () => conflict('word_mark_key_reused') },
};

/** lesson_word_marks through save_word_marks (one transaction with its batch and event). */
@Injectable()
export class WordMarksRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lessonOf(lessonId: string): Promise<WordMarksLesson | null> {
    const row = maybe(
      await this.db
        .from('lessons')
        .select('teacher_id, lesson_students(student_id)')
        .eq('id', lessonId)
        .maybeSingle(),
    );
    return row && {
      teacher_id: row.teacher_id,
      student_ids: row.lesson_students.map((s) => s.student_id),
    };
  }

  /** A replayed key writes nothing and answers the first save's count (same lesson and student). */
  async save(batch: WordMarksBatch): Promise<SavedWordMarks> {
    const data = rows(await this.db.rpc('save_word_marks', {
      p_key: batch.key,
      p_lesson: batch.lessonId,
      p_student: batch.studentId,
      p_by: batch.by,
      p_marks: [...batch.marks],
    }), SAVE_ERRORS);
    return toSaved(data);
  }

  async list(lessonId: string): Promise<LessonWordMarksList> {
    const data = rows(
      await this.db
        .from('lesson_word_marks')
        .select('student_id, word, kind')
        .eq('lesson_id', lessonId)
        .order('marked_at')
        .range(0, LIST_MAX - 1),
    );
    return toWordMarksList(data);
  }
}
