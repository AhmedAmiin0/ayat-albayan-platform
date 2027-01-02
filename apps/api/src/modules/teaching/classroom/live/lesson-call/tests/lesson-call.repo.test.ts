import type { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import { aRing, LESSON_ID, STUDENT_ID, TEACHER_PROFILE } from './lesson-call.builder';

const NEW = {
  lesson_id: LESSON_ID,
  student_id: STUDENT_ID,
  direction: 'to_student' as const,
  caller_profile_id: TEACHER_PROFILE,
  academy_day: '2026-10-05',
  seq: 2,
  decline_token_hash: 'a'.repeat(64),
  ends_at: '2026-10-05T16:10:30.000Z',
};
const ROW = {
  ...{ id: LESSON_ID, teacher: { meeting_mode: null }, rule: null },
  ...{ meeting_link: null, lesson_students: [] },
};
const DAY_KEY = 'duplicate key value violates unique constraint "lesson_rings_day_seq_key"';

describe('LessonCallRepo', () => {
  it('lesson: a trial rule marks the chip; the rule never leaks out', async () => {
    const row = { ...ROW, rule: { package: 'trial' } };
    const { db } = fakeDb({ lessons: [{ data: row }, { data: { ...row, rule: null } }] });
    const repo = new LessonCallRepo(db);
    expect(await repo.lesson(LESSON_ID)).toEqual({
      ...{ id: LESSON_ID, teacher: { meeting_mode: null }, trial: true, package: 'trial' },
      ...{ meeting_mode: null, meeting_link: null },
    });
    expect(await repo.lesson(LESSON_ID)).toMatchObject({ trial: false, package: null });
  });

  it('lesson: its way in is the teacher’s mode and the link this lesson’s family gets', async () => {
    const teacher = { profile_id: null, display_name_ar: 'أبرار', meeting_mode: 'static' };
    const own = { student: { meeting_link_override: 'https://own.example' } };
    const row = { ...ROW, teacher, meeting_link: 'https://lesson.example' };
    const { db } = fakeDb({
      lessons: [
        { data: { ...row, lesson_students: [own] } },
        { data: { ...row, lesson_students: [own, own] } },
      ],
    });
    const repo = new LessonCallRepo(db);
    const alone = await repo.lesson(LESSON_ID);
    expect(alone).toMatchObject({ meeting_mode: 'static', meeting_link: 'https://own.example' });
    expect(await repo.lesson(LESSON_ID)).toMatchObject({ meeting_link: 'https://lesson.example' });
  });

  it('student: only a student on the lesson', async () => {
    const { db, argsOf } = fakeDb({ lesson_students: [{ data: null }] });
    expect(await new LessonCallRepo(db).student(LESSON_ID, STUDENT_ID)).toBeNull();
    expect(argsOf('lesson_students', 'match')).toEqual([
      { lesson_id: LESSON_ID, student_id: STUDENT_ID },
    ]);
  });

  it('inside: entered and not left, bounded', async () => {
    const { db, calls } = fakeDb({ classroom_participants: [{ data: [] }] });
    await new LessonCallRepo(db).inside(LESSON_ID);
    const chain = calls.map((c) => [c.method, c.args]);
    expect(chain).toContainEqual(['not', ['entered_at', 'is', null]]);
    expect(chain).toContainEqual(['is', ['left_at', null]]);
    expect(chain.some(([m]) => m === 'limit')).toBe(true);
  });

  it('today: the side’s rings of the academy day, newest first', async () => {
    const ring = {
      id: aRing().build().id,
      state: 'missed',
      created_at: NEW.ends_at,
      ended_at: null,
    };
    const { db, argsOf } = fakeDb({ lesson_rings: [{ data: [ring] }] });
    const key = { studentId: STUDENT_ID, direction: 'to_student' as const, day: '2026-10-05' };
    expect(await new LessonCallRepo(db).today(key)).toEqual([ring]);
    expect(argsOf('lesson_rings', 'match')).toEqual([
      { student_id: STUDENT_ID, direction: 'to_student', academy_day: '2026-10-05' },
    ]);
    expect(argsOf('lesson_rings', 'order')).toEqual(['created_at', { ascending: false }]);
  });

  it('insert: the row back, parsed', async () => {
    const { db, argsOf } = fakeDb({ lesson_rings: [{ data: aRing().build() }] });
    expect(await new LessonCallRepo(db).insert(NEW)).toEqual(aRing().build());
    expect(argsOf('lesson_rings', 'insert')).toEqual([NEW]);
  });

  it('insert: the day key refusing a racing press is 409 daily_limit', async () => {
    const error = { code: '23505', message: DAY_KEY };
    const { db } = fakeDb({ lesson_rings: [{ error }] });
    const failed = await new LessonCallRepo(db).insert(NEW).catch((e: unknown) => e);
    expect((failed as HttpException).getStatus()).toBe(409);
    expect((failed as HttpException).getResponse()).toMatchObject({ code: 'daily_limit' });
  });

  it('insert: any other error stays a server error', async () => {
    const { db } = fakeDb({ lesson_rings: [{ error: { code: '57014', message: 'timeout' } }] });
    await expect(new LessonCallRepo(db).insert(NEW)).rejects.toThrow(/57014/);
  });
});

describe('LessonCallRepo.ownStudent: the portal’s own scope', () => {
  it('true only for a student portal_students_of gives this login', async () => {
    const mine = [{ id: STUDENT_ID }];
    const { db, argsOf } = fakeDb({ 'rpc:portal_students_of': [{ data: mine }, { data: [] }] });
    const repo = new LessonCallRepo(db);
    expect(await repo.ownStudent('g-1', STUDENT_ID)).toBe(true);
    expect(argsOf('rpc:portal_students_of', 'rpc')).toEqual([{ p_profile: 'g-1' }]);
    expect(await repo.ownStudent('g-1', STUDENT_ID)).toBe(false);
  });

  it('a failed scope read fails the call', async () => {
    const { db } = fakeDb({ 'rpc:portal_students_of': [{ error: { message: 'down' } }] });
    await expect(new LessonCallRepo(db).ownStudent('g-1', STUDENT_ID)).rejects.toThrow();
  });
});
