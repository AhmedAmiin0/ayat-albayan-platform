import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { aRing, aRingLesson, LESSON, NOW, OTHER_STUDENT, RING_ID, STUDENT } from './lesson-ring.builder';
import { GUARDIAN, TEACHER } from './lesson-ring.fakes';
import { wiredRing } from './ring-wired.test-util';

const family = { studentId: STUDENT, lessonId: LESSON };

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterAll(() => vi.useRealTimers());

describe('the state', () => {
  it('shows the teacher one callee per student, with its code', async () => {
    const w = await wiredRing({ lesson: aRingLesson().group().build() });
    const state = await w.service.state(TEACHER, LESSON);
    expect(state.callees.map((c) => [c.student_id, c.code, c.left, c.refusal])).toEqual([
      [STUDENT, 'AB-1001', 2, null],
      [OTHER_STUDENT, 'AB-1002', 2, 'no_callee'],
    ]);
    const { starts_at, ends_at } = aRingLesson().build();
    expect(state).toMatchObject({ server_now: NOW.toISOString(), starts_at, ends_at });
  });

  it('shows the family the teacher alone, its last ring and no code', async () => {
    const w = await wiredRing();
    w.repo.ringsOf.mockResolvedValueOnce([aRing().fromFamily().answered('declined').build()]);
    const state = await w.service.familyState(GUARDIAN, family);
    expect(state.callees).toEqual([
      {
        student_id: STUDENT,
        name: 'محمد علي',
        code: null,
        left: 1,
        last: { id: RING_ID, status: 'declined', expires_at: aRing().build().expires_at },
        refusal: null,
      },
    ]);
  });
});
