import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';

// The lesson was at 17:00 in Riyadh when the sender opened it (docs/83 §5.4).
const SEEN = '2026-10-04T17:00:00+03:00';
const LATER = '2026-10-04T18:00:00+03:00';
const NOW_AT_FOUR = lessonRow({
  starts_at: '2026-10-04T13:00:00+00:00',
  ends_at: '2026-10-04T13:45:00+00:00',
});

const check = vi.fn();
const teachers = { get: async () => ({ id: OTHER_TEACHER_ID, meeting_link: null }) };

function setup(row = lessonRow()) {
  const { store, writer } = fakeStore(row);
  const service = new RescheduleOneService(
    store,
    teachers as unknown as TeachersRepo,
    { check } as unknown as ConflictChecker,
    aFit(),
  );
  const move = (body: { startsAt: string; expectedStartsAt?: string; teacherId?: string }) =>
    service.reschedule({ lessonId: LESSON_ID, body: { scope: 'one', ...body }, actor: ADMIN });
  return { move, writer };
}

const STALE = {
  status: 409,
  response: {
    code: 'stale_time',
    starts_at: '2026-10-04T13:00:00.000Z',
    ends_at: '2026-10-04T13:45:00.000Z',
  },
};

describe('RescheduleOneService: a lesson whose time was corrected meanwhile', () => {
  beforeEach(() => {
    check.mockReset().mockResolvedValue([]);
  });

  it.each([
    ['another teacher at the hour that was seen', { startsAt: SEEN, teacherId: OTHER_TEACHER_ID }],
    ['another hour', { startsAt: LATER }],
    ['the hour it has by now', { startsAt: NOW_AT_FOUR.starts_at }],
  ])('%s: 409 stale_time with its present time, nothing written', async (_what, body) => {
    const { move, writer } = setup(NOW_AT_FOUR);
    await expect(move({ ...body, expectedStartsAt: SEEN })).rejects.toMatchObject(STALE);
    expect(check).not.toHaveBeenCalled();
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('the same instant in another zone is not stale', async () => {
    const { move, writer } = setup();
    await move({ startsAt: LATER, expectedStartsAt: '2026-10-04T16:00:00+02:00' });
    expect(appliedChange(writer)?.lessons[0]?.starts_at).toBe('2026-10-04T15:00:00.000Z');
  });

  it('a request that does not say what it saw moves the lesson as before', async () => {
    const { move, writer } = setup(NOW_AT_FOUR);
    await move({ startsAt: LATER });
    expect(writer.apply).toHaveBeenCalledOnce();
  });

  it('a closed lesson answers that first', async () => {
    const { move } = setup({ ...NOW_AT_FOUR, status: 'rescheduled' });
    await expect(move({ startsAt: LATER, expectedStartsAt: SEEN })).rejects.toMatchObject({
      response: { code: 'invalid_transition' },
    });
  });
});
