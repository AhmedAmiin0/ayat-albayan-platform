import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RULE_MARK } from '@/common/db/on-package';
import { RecordingAdminRepo } from './recording-admin.repo';

describe('RecordingAdminRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lesson_recordings: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new RecordingAdminRepo(db).byId('r1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lesson_recordings: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new RecordingAdminRepo(db).byId('r1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('RecordingAdminRepo.byId', () => {
  it('reads what the lesson’s rule counts on, for the group check', async () => {
    const { db, calls } = fakeDb({ lesson_recordings: [{ data: null }] });
    await new RecordingAdminRepo(db).byId('r1');
    const select = calls.find((c) => c.method === 'select');
    expect(select?.args[0]).toContain(RULE_MARK);
  });
});
