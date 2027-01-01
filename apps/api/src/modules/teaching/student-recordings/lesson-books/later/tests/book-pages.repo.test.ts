import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  LESSON_ID,
  markedRow,
  STUDENT,
} from '@/modules/teaching/student-recordings/lesson-books/later/book-pages.fakes';
import { BookPagesRepo } from '@/modules/teaching/student-recordings/lesson-books/later/book-pages.repo';

describe('BookPagesRepo', () => {
  it("reads the lesson's marks with their books in one bounded call, all students", async () => {
    const { db, trips, argsOf } = fakeDb({ lesson_page_marks: [{ data: [markedRow(14)] }] });
    expect(await new BookPagesRepo(db).marked(LESSON_ID, null)).toEqual([markedRow(14)]);
    expect(trips).toEqual(['lesson_page_marks']);
    expect(String(argsOf('lesson_page_marks', 'select')?.[0])).toContain('w, h, color, note');
    expect(argsOf('lesson_page_marks', 'eq')).toEqual(['lesson_id', LESSON_ID]);
    expect(argsOf('lesson_page_marks', 'in')).toBeUndefined();
    expect(argsOf('lesson_page_marks', 'range')).toEqual([0, 2999]);
  });

  it('leaves out typed book word marks: they have no spot on a page image (docs/74 Phase 2)', async () => {
    const { db, argsOf } = fakeDb({ lesson_page_marks: [{ data: [] }] });
    await new BookPagesRepo(db).marked(LESSON_ID, null);
    expect(argsOf('lesson_page_marks', 'not')).toEqual(['x', 'is', null]);
  });

  it("scopes a family's read to its students, and refuses a row the contract does not take", async () => {
    const bad = { ...markedRow(14), kind: 'circle' };
    const { db, argsOf } = fakeDb({ lesson_page_marks: [{ data: [] }, { data: [bad] }] });
    const repo = new BookPagesRepo(db);
    expect(await repo.marked(LESSON_ID, [STUDENT])).toEqual([]);
    expect(argsOf('lesson_page_marks', 'in')).toEqual(['student_id', [STUDENT]]);
    await expect(repo.marked(LESSON_ID, null)).rejects.toThrow();
  });

  it("reads a family login's students through portal_students_of", async () => {
    const { db, argsOf } = fakeDb({ 'rpc:portal_students_of': [{ data: [{ id: STUDENT }] }] });
    expect(await new BookPagesRepo(db).familyOf('profile-1')).toEqual([STUDENT]);
    expect(argsOf('rpc:portal_students_of', 'rpc')).toEqual([{ p_profile: 'profile-1' }]);
  });

  it("reads the lesson's students in one call", async () => {
    const { db, argsOf } = fakeDb({ lesson_students: [{ data: [{ student_id: STUDENT }] }] });
    expect(await new BookPagesRepo(db).studentsOf(LESSON_ID)).toEqual([STUDENT]);
    expect(argsOf('lesson_students', 'eq')).toEqual(['lesson_id', LESSON_ID]);
  });
});
