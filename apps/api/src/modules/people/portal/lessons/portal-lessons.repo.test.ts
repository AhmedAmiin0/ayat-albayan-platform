import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import type { Db } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { PortalSettings } from '@/modules/people/portal/portal.settings';
import { PORTAL_LESSON_SELECT, PortalLessonsRepo } from './portal-lessons.repo';

const repoOf = (db: Db) => new PortalLessonsRepo(db, readerOf(PortalSettings));

it('a family reads of each place whether it is charged and whether it is a free one', () => {
  expect(PORTAL_LESSON_SELECT).toContain('lesson_students(student_id, chargeable, counted)');
});

describe('PortalLessonsRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(repoOf(db).override('s1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(repoOf(db).override('s1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('PortalLessonsRepo reads', () => {
  const ONE = { studentId: 's1', lessonId: 'l1' };

  it('one lesson: of this student only, with everybody on it; null when not on it', async () => {
    const lesson = { id: 'l1', everybody: [] };
    const f = fakeDb({ lesson_students: [{ data: { lesson } }, { data: null }] });
    expect(await repoOf(f.db).one(ONE)).toEqual(lesson);
    expect(f.argsOf('lesson_students', 'match')).toEqual([{ student_id: 's1', lesson_id: 'l1' }]);
    expect(String(f.argsOf('lesson_students', 'select')?.[0])).toContain(
      'everybody:lesson_students(student_id, attendance, student:students(guardian_id))',
    );
    expect(await repoOf(f.db).one(ONE)).toBeNull();
  });

  it('the coming lessons never ask who else’s family is on them', async () => {
    const f = fakeDb({ lesson_students: [{ data: [] }] });
    await repoOf(f.db).ahead({ studentId: 's1', since: 'S', until: 'U' });
    expect(String(f.argsOf('lesson_students', 'select')?.[0])).not.toMatch(/everybody|guardian_id/);
  });

  it('the student’s own room, or none', async () => {
    const f = fakeDb({ students: [{ data: { meeting_link_override: 'room' } }, { data: null }] });
    expect(await repoOf(f.db).override('s1')).toBe('room');
    expect(await repoOf(f.db).override('s2')).toBeNull();
  });

  it('requests: only those this login sent; no lessons, no read', async () => {
    const f = fakeDb({ lesson_proposals: [{ data: [{ id: 'p1' }] }] });
    expect(await repoOf(f.db).requests({ lessonIds: [], userId: 'u1' })).toEqual([]);
    expect(f.calls).toEqual([]);
    expect(await repoOf(f.db).requests({ lessonIds: ['l1'], userId: 'u1' })).toEqual([{ id: 'p1' }]);
    expect(f.argsOf('lesson_proposals', 'match')).toEqual([
      { requested_by: 'family', created_by: 'u1' },
    ]);
  });

  it('the join window comes from the settings', async () => {
    expect(await repoOf(fakeDb({}).db).readSettings()).toBeTypeOf('object');
  });
});
