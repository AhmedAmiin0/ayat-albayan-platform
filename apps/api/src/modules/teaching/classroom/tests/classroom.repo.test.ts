import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { Db } from '@/common/db/db.module';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';

const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };
const repo = (db: Db) => new ClassroomRepo(db, readerOf(ClassroomSettings));

describe('ClassroomRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(repo(db).lesson('l1'))).toEqual(DUPLICATE);
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(repo(db).lesson('l1'))).toEqual(FAILED);
  });
});

describe('ClassroomRepo.isOn: may this student still come in?', () => {
  it('yes while they are on the lesson, no once they were taken off it', async () => {
    const t = fakeDb({ lesson_students: [{ data: { student_id: 's1' } }, { data: null }] });
    expect(await repo(t.db).isOn('l1', 's1')).toBe(true);
    expect(await repo(t.db).isOn('l1', 's1')).toBe(false);
    expect(t.argsOf('lesson_students', 'match')).toEqual([{ lesson_id: 'l1', student_id: 's1' }]);
  });

  it('a failed read lets nobody in', async () => {
    const { db } = fakeDb({ lesson_students: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(repo(db).isOn('l1', 's1'))).toEqual(FAILED);
  });
});
