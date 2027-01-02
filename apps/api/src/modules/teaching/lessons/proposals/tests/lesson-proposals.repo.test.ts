import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonProposalRepo } from '@/modules/teaching/lessons/proposals/lesson-proposals.repo';

const NEW = {
  lesson_id: 'l1',
  teacher_id: 't1',
  proposed_starts_at: '2026-11-01T10:00:00Z',
  note: null,
  created_by: 'p1',
};

describe('LessonProposalRepo error paths: the answer a failed query gives today', () => {
  it('create: a unique violation is the local 409 proposal_pending', async () => {
    const { db } = fakeDb({ lesson_proposals: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new LessonProposalRepo(db).create(NEW))).toEqual({
      status: 409,
      body: { code: 'proposal_pending', message: 'proposal_pending' },
    });
  });

  it('create: any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lesson_proposals: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new LessonProposalRepo(db).create(NEW))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });

  it('get: a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lesson_proposals: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new LessonProposalRepo(db).get('p1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });
});

describe('LessonProposalRepo.ownOn: whose child on a shared lesson asked', () => {
  const on = (student_id: string, own: string | null, guardian: string | null) => ({
    ...{ student_id, student: { profile_id: own, guardian: { profile_id: guardian } } },
  });

  it("the login's own children, or the student who signs in; never the other family's", async () => {
    const rows = [on('s1', null, 'mother'), on('s2', 'teen', 'father'), on('s3', null, null)];
    const read = () => new LessonProposalRepo(fakeDb({ lesson_students: [{ data: rows }] }).db);
    expect(await read().ownOn('l1', 'mother')).toEqual(['s1']);
    expect(await read().ownOn('l1', 'teen')).toEqual(['s2']);
    expect(await read().ownOn('l1', 'stranger')).toEqual([]);
  });
});

describe('LessonProposalRepo.pendingLessonIds', () => {
  it('the lessons that wait for an answer, oldest first; one asker only when named', async () => {
    const data = [{ lesson_id: 'l1' }, { lesson_id: 'l2' }];
    const t = fakeDb({ lesson_proposals: [{ data }, { data: [] }] });
    const repo = new LessonProposalRepo(t.db);
    expect(await repo.pendingLessonIds()).toEqual(['l1', 'l2']);
    expect(await repo.pendingLessonIds('teacher')).toEqual([]);
    const asked = t.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(asked).toEqual([
      ['status', 'pending'],
      ['status', 'pending'],
      ['requested_by', 'teacher'],
    ]);
  });
});
