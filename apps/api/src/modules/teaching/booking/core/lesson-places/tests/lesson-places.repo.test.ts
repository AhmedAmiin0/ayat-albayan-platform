import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  LESSON,
  NEXT,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';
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
    'course_owner',
    'last_of_rule',
    'course_paused',
    'already_on_lesson',
  ])('%s raised by the database is 409 with its code', async (code) => {
    expect(await answerOfRejection(change(raised(code)))).toMatchObject({
      status: 409,
      body: { code },
    });
  });

  it('the last student: names the lesson to cancel first, when the database said it', async () => {
    const details = '|2027-02-01T14:00:00+00:00';
    const alone = { error: { ...raised('last_student').error, details } };
    expect(await answerOfRejection(change(alone))).toMatchObject({
      status: 409,
      body: { code: 'last_student', startsAt: '2027-02-01T14:00:00.000Z' },
    });
    const { body } = await answerOfRejection(change(raised('last_student')));
    expect(body).toEqual({ code: 'last_student', message: 'last_student' });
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

describe('LessonPlacesRepo reads', () => {
  const place = (id: string, counted = true) => ({
    ...{ student_id: id, counted },
    student: { name: `name-${id}`, code: null },
  });
  const view = (id: string, counted: boolean, on_lesson: boolean) => ({
    ...{ id, name: `name-${id}`, code: null, counted, on_lesson },
  });

  it('the lesson: whose package its rule carries, and who is on it', async () => {
    const rule = { status: 'paused', sub: { student_id: 's1' } };
    const row = { id: LESSON, rule, lesson_students: [{ student_id: 's2' }] };
    const repo = new LessonPlacesRepo(fakeDb({ lessons: [{ data: row }] }).db);
    expect(await repo.lesson(LESSON)).toEqual({
      ...{ id: LESSON, running: false, paused: true, owner_id: 's1', student_ids: ['s2'] },
    });
  });

  it('the teachers of some lessons, each once', async () => {
    const data = [{ teacher_id: 't1' }, { teacher_id: 't2' }, { teacher_id: 't1' }];
    const fake = fakeDb({ lessons: [{ data }] });
    expect(await new LessonPlacesRepo(fake.db).teachersOf([LESSON, NEXT])).toEqual(['t1', 't2']);
    expect(fake.argsOf('lessons', 'in')).toEqual(['id', [LESSON, NEXT]]);
  });

  it('the students: those on the lesson, then those on its weekly rule alone', async () => {
    const rule = { schedule_rule_students: [place('s1'), place('s3')] };
    const row = { lesson_students: [place('s1'), place('s2', false)], rule };
    const repo = new LessonPlacesRepo(fakeDb({ lessons: [{ data: row }] }).db);
    expect(await repo.students(LESSON)).toEqual([
      ...[view('s1', true, true), view('s2', false, true), view('s3', true, false)],
    ]);
  });
});
