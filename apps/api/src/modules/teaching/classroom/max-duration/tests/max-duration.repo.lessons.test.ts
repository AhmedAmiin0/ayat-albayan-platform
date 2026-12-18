import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MaxDurationRepo } from '@/modules/teaching/classroom/max-duration/max-duration.repo';
import { L1, L2, S1 } from './max-duration.fakes';

const ENDS = '2026-10-30T11:50:00.000Z';
const LESSON = { id: L1, ends_at: ENDS, status: 'scheduled', room_ended_at: null };
const STUDENT_LINK = { student_id: S1 };
const INSIDE = [
  { lesson_id: L1, role: 'teacher', link: null },
  { lesson_id: L2, role: 'guest', link: STUDENT_LINK },
  { lesson_id: L1, role: 'guest', link: STUDENT_LINK },
];

describe('MaxDurationRepo.roomLessons', () => {
  it('reads the lessons and who is inside their rooms now, one batched read each', async () => {
    const { db, trips, argsOf } = fakeDb({
      lessons: [{ data: [LESSON] }],
      classroom_participants: [{ data: INSIDE }],
    });
    const out = await new MaxDurationRepo(db).roomLessons([L1, L2]);
    const inside = [{ role: 'teacher', link: null }, { role: 'guest', link: STUDENT_LINK }];
    expect(out).toEqual([{ ...LESSON, inside }]);
    expect(trips.toSorted()).toEqual(['classroom_participants', 'lessons']);
    expect(argsOf('lessons', 'select')).toEqual(['id, ends_at, status, room_ended_at']);
    expect(argsOf('lessons', 'in')).toEqual(['id', [L1, L2]]);
    const columns = 'lesson_id, role, link:lesson_join_links(student_id)';
    expect(argsOf('classroom_participants', 'select')).toEqual([columns]);
    expect(argsOf('classroom_participants', 'in')).toEqual(['lesson_id', [L1, L2]]);
    expect(argsOf('classroom_participants', 'not')).toEqual(['entered_at', 'is', null]);
    expect(argsOf('classroom_participants', 'is')).toEqual(['left_at', null]);
  });

  it('no due lesson room: no read at all', async () => {
    const { db, trips } = fakeDb({});
    expect(await new MaxDurationRepo(db).roomLessons([])).toEqual([]);
    expect(trips).toEqual([]);
  });

  it('a failed read rejects, so the run closes nothing', async () => {
    const { db } = fakeDb({
      lessons: [{ data: [LESSON] }],
      classroom_participants: [{ error: PG_ERRORS.other }],
    });
    const failed = { status: 500, body: 'db error XX000: boom' };
    expect(await answerOfRejection(new MaxDurationRepo(db).roomLessons([L1]))).toEqual(failed);
  });
});
