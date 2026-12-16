import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { KEY, LESSON_ID, STUDENT, TEACHER_ID } from '@/modules/reporting/word-marks/word-marks.fakes';
import { WordMarksRepo } from '@/modules/reporting/word-marks/word-marks.repo';

const MARKS = [{ word: '2:255:1', kind: 'mistake' as const }];

describe('WordMarksRepo', () => {
  it("reads the lesson's teacher and students in one round trip", async () => {
    const lesson = { teacher_id: TEACHER_ID, lesson_students: [{ student_id: STUDENT }] };
    const { db, trips } = fakeDb({ lessons: [{ data: lesson }] });
    expect(await new WordMarksRepo(db).lessonOf(LESSON_ID)).toEqual({
      teacher_id: TEACHER_ID,
      student_ids: [STUDENT],
    });
    expect(trips).toEqual(['lessons']);
  });

  it('an unknown lesson is null', async () => {
    const { db } = fakeDb({ lessons: [{ data: null }] });
    expect(await new WordMarksRepo(db).lessonOf(LESSON_ID)).toBeNull();
  });

  it('saves the whole batch in one call of save_word_marks', async () => {
    const { db, trips, argsOf } = fakeDb({ 'rpc:save_word_marks': [{ data: [{ saved: 1, replayed: false }] }] });
    const input = { key: KEY, lessonId: LESSON_ID, studentId: STUDENT, by: 'te-1', marks: MARKS };
    expect(await new WordMarksRepo(db).save(input)).toEqual({ saved: 1, replayed: false });
    expect(trips).toEqual(['rpc:save_word_marks']);
    expect(argsOf('rpc:save_word_marks', 'rpc')).toEqual([
      { p_key: KEY, p_lesson: LESSON_ID, p_student: STUDENT, p_by: 'te-1', p_marks: MARKS },
    ]);
  });

  it('a failed save is an error, never a silent zero', async () => {
    const { db } = fakeDb({ 'rpc:save_word_marks': [{ error: { code: 'XX000', message: 'boom' } }] });
    const input = { key: KEY, lessonId: LESSON_ID, studentId: STUDENT, by: 'te-1', marks: MARKS };
    await expect(new WordMarksRepo(db).save(input)).rejects.toBeTruthy();
  });

  it('a key reused for another lesson or student is a 409 conflict, never a replay', async () => {
    const error = { code: 'P0001', message: 'word_mark_key_reused' };
    const { db } = fakeDb({ 'rpc:save_word_marks': [{ error }] });
    const input = { key: KEY, lessonId: LESSON_ID, studentId: STUDENT, by: 'te-1', marks: MARKS };
    await expect(new WordMarksRepo(db).save(input)).rejects.toMatchObject({
      status: 409,
      response: { code: 'word_mark_key_reused' },
    });
  });

  it('lists the lesson marks with explicit columns, bounded', async () => {
    const row = { student_id: STUDENT, word: '1:1:1', kind: 'note' };
    const { db, argsOf } = fakeDb({ lesson_word_marks: [{ data: [row] }] });
    expect(await new WordMarksRepo(db).list(LESSON_ID)).toEqual({ marks: [row] });
    expect(argsOf('lesson_word_marks', 'select')).toEqual(['student_id, word, kind']);
    expect(argsOf('lesson_word_marks', 'eq')).toEqual(['lesson_id', LESSON_ID]);
    expect(argsOf('lesson_word_marks', 'range')).toBeDefined();
  });
});
