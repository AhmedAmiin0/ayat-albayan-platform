import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonLinksRepo } from './lesson-links.repo';

describe('LessonLinksRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new LessonLinksRepo(db).lesson('l1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new LessonLinksRepo(db).lesson('l1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('LessonLinksRepo.roomTimes: what opens our classroom', () => {
  it('one read of the lesson as it stands; null when there is none', async () => {
    const times = {
      ...{ starts_at: '2026-11-06T12:00:00Z', ends_at: '2026-11-06T12:30:00Z' },
      ...{ room_opened_at: null },
    };
    const { db, argsOf, trips } = fakeDb({ lessons: [{ data: times }] });
    expect(await new LessonLinksRepo(db).roomTimes('l1')).toEqual(times);
    expect(argsOf('lessons', 'select')).toEqual(['starts_at, ends_at, room_opened_at']);
    expect(argsOf('lessons', 'eq')).toEqual(['id', 'l1']);
    expect(trips).toEqual(['lessons']);
    expect(await new LessonLinksRepo(fakeDb({}).db).roomTimes('l1')).toBeNull();
  });
});
