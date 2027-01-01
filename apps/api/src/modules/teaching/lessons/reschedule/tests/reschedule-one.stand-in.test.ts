import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { conflict } from '@/common/http/errors';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';

// What a stand-in adds to today's one-lesson move (docs/83 §5.4): whose lesson it was, and the
// confirmation of the same hour. Without the mark the move writes what it always wrote.

const SAME = '2026-10-04T17:00:00+03:00';
const LATER = '2026-10-04T18:00:00+03:00';
const CONFIRMED = lessonRow({
  status: 'confirmed',
  confirmed_at: '2026-10-01T08:00:00+00:00',
  teacher_confirmed_at: '2026-10-01T09:00:00+00:00',
});

const checker = { check: vi.fn() };
const person = { id: OTHER_TEACHER_ID, meeting_link: null };
const teachers = { get: vi.fn(async () => person) } as unknown as TeachersRepo;

function setup(row: LessonRow) {
  const s = fakeStore(row);
  const heard = vi.fn(async (_change: ScheduleChange) => undefined);
  s.events.onScheduleChange(heard);
  const service = new RescheduleOneService(
    s.store,
    teachers,
    checker as unknown as ConflictChecker,
    aFit(),
  );
  const move = (startsAt: string, standIn?: boolean) =>
    service.reschedule({
      lessonId: LESSON_ID,
      body: { scope: 'one', startsAt, teacherId: OTHER_TEACHER_ID },
      actor: ADMIN,
      ...(standIn === undefined ? {} : { standIn }),
    });
  return { ...s, heard, move };
}

const marksOf = (writer: ReturnType<typeof fakeStore>['writer']) => {
  const { keep_confirmed, stand_in_for } = appliedChange(writer)?.lessons[0] ?? {};
  return { keep_confirmed, stand_in_for };
};

describe('RescheduleOneService: a stand-in', () => {
  beforeEach(() => {
    checker.check.mockReset().mockResolvedValue([]);
  });

  it('the same hour of a confirmed lesson: marked, and it asks to stay confirmed', async () => {
    const { move, writer, heard } = setup(CONFIRMED);
    const id = await move(SAME, true);
    expect(marksOf(writer)).toEqual({ keep_confirmed: true, stand_in_for: TEACHER_ID });
    expect(appliedChange(writer)?.lessons[0]).not.toHaveProperty('teacher_confirmed_at');
    expect(heard).toHaveBeenCalledWith(
      expect.objectContaining({ lessonId: id, standInFrom: TEACHER_ID }),
    );
  });

  it('the same hour of a lesson nobody confirmed: marked, nothing to keep', async () => {
    const { move, writer } = setup(lessonRow());
    await move(SAME, true);
    expect(marksOf(writer)).toEqual({ keep_confirmed: undefined, stand_in_for: TEACHER_ID });
    expect(appliedChange(writer)?.lessons[0]).not.toHaveProperty('keep_confirmed');
  });

  it('another hour: marked the same way, not confirmed, and it says who held it', async () => {
    const { move, writer, heard } = setup(CONFIRMED);
    const id = await move(LATER, true);
    expect(marksOf(writer)).toEqual({ keep_confirmed: undefined, stand_in_for: TEACHER_ID });
    expect(heard).toHaveBeenCalledWith({
      kind: 'lesson_rescheduled',
      lessonId: id,
      fromStartsAt: CONFIRMED.starts_at,
      actorId: ADMIN.id,
      standInFrom: TEACHER_ID,
    });
  });

  it('a clash refuses a stand-in as it refuses any move', async () => {
    checker.check.mockResolvedValue([{ kind: 'teacher_busy' }]);
    const { move, writer } = setup(CONFIRMED);
    await expect(move(SAME, true)).rejects.toMatchObject({ response: { code: 'conflict' } });
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('two people at once: the second reads that the lesson was already decided', async () => {
    const { move, writer, heard } = setup(CONFIRMED);
    writer.apply.mockRejectedValue(conflict('invalid_transition'));
    await expect(move(SAME, true)).rejects.toMatchObject({
      status: 409,
      response: { code: 'invalid_transition', from: 'confirmed', event: 'reschedule' },
    });
    expect(heard).not.toHaveBeenCalled();
  });

  it.each([undefined, false])('without the mark (%s) nothing is added', async (standIn) => {
    const { move, writer, heard } = setup(CONFIRMED);
    await move(SAME, standIn);
    const lesson = appliedChange(writer)?.lessons[0];
    expect(lesson).not.toHaveProperty('keep_confirmed');
    expect(lesson).not.toHaveProperty('stand_in_for');
    expect(heard.mock.calls[0]?.[0]).not.toHaveProperty('standInFrom');
  });
});
