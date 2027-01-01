import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LESSON, NEXT } from '@/modules/teaching/booking/core/lesson-places/lesson-places.fakes';
import { LessonPlacesRepo } from '@/modules/teaching/booking/core/lesson-places/lesson-places.repo';
import type { PlaceWrite } from '@/modules/teaching/booking/core/lesson-places/lesson-places.types';

const RPC = 'rpc:change_lesson_students';
const WRITE = { action: 'add' } as unknown as PlaceWrite;
const raised = (message: string) => ({ error: { code: 'P0001', message } });
const change = (result: object) =>
  new LessonPlacesRepo(fakeDb({ [RPC]: [result] }).db).change(WRITE);

describe('LessonPlacesRepo.change', () => {
  it('answers the lessons it touched, also on a replay', async () => {
    const answer = { lessons: [LESSON, NEXT], replayed: true };
    expect(await change({ data: answer })).toEqual(answer);
  });

  it.each([
    'lesson_changed',
    'student_clash',
    'last_student',
    'course_paused',
    'already_on_lesson',
  ])('%s raised by the database is 409 with its code', async (code) => {
    expect(await answerOfRejection(change(raised(code)))).toMatchObject({
      status: 409,
      body: { code },
    });
  });

  it('an unknown lesson is 404, anything else 500', async () => {
    expect(await answerOfRejection(change(raised('lesson_not_found')))).toMatchObject({
      status: 404,
    });
    expect(await answerOfRejection(change({ error: PG_ERRORS.other }))).toMatchObject({
      status: 500,
    });
  });
});

describe('LessonPlacesRepo.packageOf', () => {
  const packageOf = (status: string, remaining = 3) => {
    const { db } = fakeDb({
      subscriptions: [{ data: [{ id: 's1', status }] }],
      v_subscription_balance: [{ data: { remaining, lessons_total: 8 } }],
    });
    return new LessonPlacesRepo(db).packageOf('student');
  };

  it.each(['active', 'unpaid'])('a package that is %s runs: its lessons left', async (status) => {
    expect(await packageOf(status)).toEqual({ lessons_left: 3, lessons_total: 8 });
  });

  it.each(['cancelled', 'expired', 'paused'])('one that is %s does not', async (status) => {
    expect(await packageOf(status)).toBeNull();
  });
});
