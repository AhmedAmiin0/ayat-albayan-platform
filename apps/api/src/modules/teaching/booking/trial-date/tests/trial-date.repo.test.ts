import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { TrialDateRepo } from '@/modules/teaching/booking/trial-date/trial-date.repo';

const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };

describe('TrialDateRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new TrialDateRepo(db).student('s1'))).toEqual(DUPLICATE);
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new TrialDateRepo(db).student('s1'))).toEqual(FAILED);
  });
});

describe('TrialDateRepo.trialLessons', () => {
  it('the trials booked here, then the imported ones; never a place that is merely free', async () => {
    const own = { lesson: { id: 'a' } };
    const old = { lesson: { id: 'b' } };
    const t = fakeDb({ lesson_students: [{ data: [own] }, { data: [old] }] });
    expect(await new TrialDateRepo(t.db).trialLessons('s1')).toEqual([own, old]);
    const asked = t.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(asked).toContainEqual(['chargeable', false]);
    expect(asked).toContainEqual(['counted', true]);
  });

  it('either read failing is an error, not a student without a trial', async () => {
    const failed = { error: PG_ERRORS.other };
    const first = fakeDb({ lesson_students: [failed] });
    expect(await answerOfRejection(new TrialDateRepo(first.db).trialLessons('s1'))).toEqual(FAILED);
    const second = fakeDb({ lesson_students: [{ data: [] }, failed] });
    expect(await answerOfRejection(new TrialDateRepo(second.db).trialLessons('s1'))).toEqual(
      FAILED,
    );
  });
});
