import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  BOOK,
  KEY,
  LESSON_ID,
  OTHER_BOOK,
  pageMark,
  STUDENT,
  TEACHER_ID,
  TEACHER_LOGIN,
} from '@/modules/reporting/page-marks/page-marks.fakes';
import { PageMarksRepo } from '@/modules/reporting/page-marks/page-marks.repo';

const SAVE = 'rpc:save_page_marks';
const batch = {
  key: KEY,
  lessonId: LESSON_ID,
  studentId: STUDENT,
  by: TEACHER_LOGIN,
  marks: [pageMark()],
};

describe('PageMarksRepo', () => {
  it("reads the lesson's teacher and students in one round trip; unknown is null", async () => {
    const lesson = { teacher_id: TEACHER_ID, lesson_students: [{ student_id: STUDENT }] };
    const { db, trips } = fakeDb({ lessons: [{ data: lesson }, { data: null }] });
    const repo = new PageMarksRepo(db);
    expect(await repo.lessonOf(LESSON_ID)).toEqual({
      teacher_id: TEACHER_ID,
      student_ids: [STUDENT],
    });
    expect(await repo.lessonOf(LESSON_ID)).toBeNull();
    expect(trips).toEqual(['lessons', 'lessons']);
  });

  it('asks which books the teacher may open in one call for the whole batch', async () => {
    const { db, trips, argsOf } = fakeDb({ 'rpc:open_books_of': [{ data: [BOOK] }] });
    expect(await new PageMarksRepo(db).openBooks(TEACHER_ID, [BOOK, OTHER_BOOK])).toEqual([BOOK]);
    expect(trips).toEqual(['rpc:open_books_of']);
    expect(argsOf('rpc:open_books_of', 'rpc')).toEqual([
      { p_teacher: TEACHER_ID, p_books: [BOOK, OTHER_BOOK] },
    ]);
  });

  it('saves the whole batch in one call of save_page_marks', async () => {
    const { db, trips, argsOf } = fakeDb({ [SAVE]: [{ data: [{ saved: 1, replayed: false }] }] });
    expect(await new PageMarksRepo(db).save(batch)).toEqual({ saved: 1, replayed: false });
    expect(trips).toEqual([SAVE]);
    expect(argsOf(SAVE, 'rpc')).toEqual([
      {
        p_key: KEY,
        p_lesson: LESSON_ID,
        p_student: STUDENT,
        p_by: TEACHER_LOGIN,
        p_marks: [pageMark()],
      },
    ]);
  });

  it('a failed save is an error, never a silent zero', async () => {
    const { db } = fakeDb({ [SAVE]: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new PageMarksRepo(db).save(batch)).rejects.toBeTruthy();
  });

  it('a key reused for another lesson or student is a 409 conflict, never a replay', async () => {
    const error = { code: 'P0001', message: 'page_mark_key_reused' };
    const { db } = fakeDb({ [SAVE]: [{ error }] });
    await expect(new PageMarksRepo(db).save(batch)).rejects.toMatchObject({
      status: 409,
      response: { code: 'page_mark_key_reused' },
    });
  });

  it("lists the lesson's marks with the book title, explicit columns, bounded", async () => {
    const row = {
      student_id: STUDENT,
      book_id: BOOK,
      page: 3,
      kind: 'mistake',
      note: null,
      lesson_books: { title: 'كتاب معطّل' },
    };
    const { db, argsOf } = fakeDb({ lesson_page_marks: [{ data: [row] }] });
    const list = await new PageMarksRepo(db).list(LESSON_ID);
    expect(list).toEqual([row]);
    expect(argsOf('lesson_page_marks', 'select')).toEqual([
      'student_id, book_id, book_version, page, kind, note, verse, half, word, letter, lesson_books(title)',
    ]);
    expect(argsOf('lesson_page_marks', 'eq')).toEqual(['lesson_id', LESSON_ID]);
    expect(argsOf('lesson_page_marks', 'range')).toBeDefined();
  });
});
