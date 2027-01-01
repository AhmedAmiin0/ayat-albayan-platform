import { expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { TouchedLessonsRepo } from '@/modules/teaching/lessons/reschedule/stand-in/touched';

const day = (n: number) => new Date(Date.UTC(2027, 0, n));
const ASK = { teacherId: 'sara', days: { from: day(17), to: day(20) }, now: day(1) };

const given = (result: FakeResult) => {
  const fake = fakeDb({ lessons: [result] });
  return { ...fake, count: new TouchedLessonsRepo(fake.db).givenAway(ASK) };
};

it('counts the lessons a stand-in holds for this teacher on those days', async () => {
  const { count, calls } = given({ count: 3 });
  expect(await count).toBe(3);
  expect(calls.map((c) => [c.method, ...c.args])).toEqual(
    expect.arrayContaining([
      ['eq', 'stand_in_for', 'sara'],
      ['gt', 'starts_at', day(1).toISOString()],
      ['lt', 'starts_at', day(20).toISOString()],
      ['gt', 'ends_at', day(17).toISOString()],
    ]),
  );
});

it('no count reads as none, and a failed query is a 500', async () => {
  expect(await given({ count: null }).count).toBe(0);
  const answer = await answerOfRejection(given({ error: PG_ERRORS.other }).count);
  expect(answer).toMatchObject({ status: 500 });
});
