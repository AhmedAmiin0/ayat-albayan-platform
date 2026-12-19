import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonRingRepo } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.repo';
import { aRing, aStudent, LESSON, NOW, RING_ID, STUDENT, TEACHER_PROFILE } from './lesson-ring.builder';

const row = { ...aRing().build(), direction: 'teacher_to_family', answer: null };
const insert = {
  lesson_id: LESSON,
  student_id: STUDENT,
  direction: 'teacher_to_family' as const,
  seq: 1,
  caller_profile_id: TEACHER_PROFILE,
};

describe('LessonRingRepo', () => {
  it('turns a second request for the same seq into already_ringing', async () => {
    const message = 'duplicate key value violates unique constraint "lesson_rings_pair_seq_key"';
    const f = fakeDb({ lesson_rings: [{ error: { code: '23505', message } }] });
    const err = await new LessonRingRepo(f.db).insertRing(insert).catch((e: unknown) => e);
    expect([err instanceof HttpException ? err.getStatus() : 0, errorCode(err)]).toEqual([
      409,
      'already_ringing',
    ]);
  });

  it('writes the ring and parses its direction and answer', async () => {
    const f = fakeDb({ lesson_rings: [{ data: row }] });
    expect(await new LessonRingRepo(f.db).insertRing(insert)).toEqual(aRing().build());
    expect(f.argsOf('lesson_rings', 'insert')).toEqual([insert]);
  });

  it('answers only an unanswered ring that still rings, and reads null when none matched', async () => {
    const f = fakeDb({ lesson_rings: [{ data: null }] });
    const write = { id: RING_ID, answer: 'joined' as const, by: 'guardian-1', now: NOW };
    expect(await new LessonRingRepo(f.db).answerRing(write)).toBeNull();
    const at = NOW.toISOString();
    expect(f.argsOf('lesson_rings', 'update')).toEqual([
      { answer: 'joined', answered_at: at, answered_by: 'guardian-1' },
    ]);
    expect(f.argsOf('lesson_rings', 'is')).toEqual(['answer', null]);
    expect(f.argsOf('lesson_rings', 'gt')).toEqual(['expires_at', at]);
  });

  it('reads the lesson with its students flattened, and null for an unknown one', async () => {
    const lesson = { id: LESSON, lesson_students: [{ student: aStudent() }, { student: null }] };
    const f = fakeDb({ lessons: [{ data: lesson }, { data: null }] });
    const repo = new LessonRingRepo(f.db);
    expect(await repo.lessonForRing(LESSON)).toEqual({ id: LESSON, students: [aStudent()] });
    expect(await repo.lessonForRing(LESSON)).toBeNull();
  });

  it('reads a ring with its lesson, and null without one', async () => {
    const times = { starts_at: 'a', ends_at: 'b', teacher: null };
    const found = { ...row, lesson: times, student: aStudent() };
    const f = fakeDb({ lesson_rings: [{ data: found }, { data: { ...found, lesson: null } }] });
    const repo = new LessonRingRepo(f.db);
    const ring = aRing().build();
    expect(await repo.ringById(RING_ID)).toEqual({ ring, lesson: times, student: aStudent() });
    expect(await repo.ringById(RING_ID)).toBeNull();
  });

  it('reads the lesson rings by seq, bounded', async () => {
    const f = fakeDb({ lesson_rings: [{ data: [row] }] });
    expect(await new LessonRingRepo(f.db).ringsOf(LESSON)).toEqual([aRing().build()]);
    expect(f.argsOf('lesson_rings', 'order')).toEqual(['seq']);
    expect(f.argsOf('lesson_rings', 'range')).toEqual([0, 199]);
  });
});
