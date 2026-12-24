import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { dayBounds } from './student-recordings.mapper';
import { StudentRecordingRepo } from './student-recordings.repo';
import { joinRow, STUDENT } from './student-recordings.fakes';

const eqs = (f: ReturnType<typeof fakeDb>) =>
  f.calls.filter((c) => c.method === 'eq').map((c) => c.args);
const query = { page: 3, pageSize: 10 };

describe('StudentRecordingQueries.page', () => {
  it('joins through lesson_students for this student, newest first, one page of the range', async () => {
    const f = fakeDb({ lesson_recordings: [{ data: [joinRow()], count: 31 }] });
    const out = await new StudentRecordingRepo(f.db).page({
      studentId: STUDENT,
      onlyTeacherId: null,
      query,
    });
    expect(out).toEqual({ rows: [joinRow()], total: 31 });
    expect(eqs(f)).toEqual([['lessons.lesson_students.student_id', STUDENT]]);
    expect(f.argsOf('lesson_recordings', 'order')).toEqual(['started_at', { ascending: false }]);
    expect(f.argsOf('lesson_recordings', 'range')).toEqual([20, 29]);
  });

  it('a teacher without the assignment is limited to their own lessons; filters narrow it further', async () => {
    const f = fakeDb({ lesson_recordings: [{ data: [] }] });
    const q = { ...query, from: '2026-10-01', to: '2026-10-31', teacherId: 'T2' };
    await new StudentRecordingRepo(f.db).page({
      studentId: STUDENT,
      onlyTeacherId: 'T1',
      query: q,
    });
    expect(eqs(f)).toEqual([
      ['lessons.lesson_students.student_id', STUDENT],
      ['lessons.teacher_id', 'T1'],
      ['lessons.teacher_id', 'T2'],
    ]);
    expect(f.argsOf('lesson_recordings', 'gte')).toEqual([
      'lessons.starts_at',
      '2026-10-01T00:00:00.000Z',
    ]);
    expect(f.argsOf('lesson_recordings', 'lt')).toEqual([
      'lessons.starts_at',
      '2026-11-01T00:00:00.000Z',
    ]);
  });
});

describe('StudentRecordingRepo.taughtBy', () => {
  it('a lesson of this teacher with the child; one of a group course does not count', async () => {
    const f = fakeDb({ lesson_students: [{ data: [{ lesson_id: 'L1' }] }, { data: [] }] });
    const repo = new StudentRecordingRepo(f.db);
    const pair = { teacherId: 'T1', studentId: STUDENT };
    expect([await repo.taughtBy(pair), await repo.taughtBy(pair)]).toEqual([true, false]);
    expect(eqs(f)).toContainEqual(['student_id', STUDENT]);
    expect(eqs(f)).toContainEqual(['lessons.teacher_id', 'T1']);
    expect(seatsLeftOut(f, 'lesson_students', 'lessons.')).toBe(true);
  });
});

describe('StudentRecordingQueries.doneLessonIds', () => {
  it('finished recordings of this student, one id per lesson, narrowed to a teacher’s own lessons', async () => {
    const f = fakeDb({
      lesson_recordings: [
        {
          data: [
            { lesson_id: 'L1' },
            { lesson_id: 'L1' },
            { lesson_id: null },
            { lesson_id: 'L2' },
          ],
        },
      ],
    });
    expect(
      await new StudentRecordingRepo(f.db).doneLessonIds({
        studentId: STUDENT,
        onlyTeacherId: 'T1',
      }),
    ).toEqual(['L1', 'L2']);
    expect(eqs(f)).toEqual([
      ['lessons.lesson_students.student_id', STUDENT],
      ['status', 'done'],
      ['lessons.teacher_id', 'T1'],
    ]);
  });
});

describe('dayBounds', () => {
  it('is [from 00:00, day after to 00:00) in UTC; open ends stay null', () => {
    expect(dayBounds({ from: '2026-12-31', to: '2026-12-31' })).toEqual({
      gte: '2026-12-31T00:00:00.000Z',
      lt: '2027-01-01T00:00:00.000Z',
    });
    expect(dayBounds({})).toEqual({ gte: null, lt: null });
  });
});

describe('StudentRecordingRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new StudentRecordingRepo(db).student('s1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new StudentRecordingRepo(db).student('s1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});
