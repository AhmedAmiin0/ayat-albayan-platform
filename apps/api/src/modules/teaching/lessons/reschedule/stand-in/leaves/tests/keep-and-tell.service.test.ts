import { describe, expect, it, vi } from 'vitest';
import { LessonEvents, type ScheduleChange } from '@/common/infra/events/lesson-events';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ADMIN, LESSON_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { StandInModule } from '@/modules/teaching/lessons/reschedule/stand-in';
import {
  KeepAndTell,
  KeepInLeave,
  LeavesRepo,
} from '@/modules/teaching/lessons/reschedule/stand-in/leaves';

const LEAVE = 'e1000000-0000-4000-8000-000000000001';

function setup(answer: string) {
  const { db } = fakeDb({ 'rpc:keep_lesson_in_leave': [{ data: answer }] });
  const events = new LessonEvents();
  const heard = vi.fn(async (_change: ScheduleChange) => undefined);
  events.onScheduleChange(heard);
  const service = new KeepAndTell(new LeavesRepo(db), events);
  const asked = { lessonId: LESSON_ID, timeOffId: LEAVE, actorId: ADMIN.id };
  const keep = () => service.keep({ ...asked, expectedStartsAt: '2026-10-04T14:00:00.000Z' });
  return { keep, heard };
}

describe('KeepAndTell: the teacher hears that the lesson stays (docs/81 §5.7)', () => {
  it('the answer is announced once, with who gave it and when', async () => {
    const { keep, heard } = setup('kept');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-02T10:00:00Z') });
    await expect(keep()).resolves.toBe(true);
    vi.useRealTimers();
    const answered = { timeOffId: LEAVE, answeredAt: '2026-10-02T10:00:00.000Z' };
    expect(heard.mock.calls).toEqual([
      [{ kind: 'lesson_kept', lessonId: LESSON_ID, ...answered, actorId: ADMIN.id }],
    ]);
  });

  it('two people at once: the second press announces nothing', async () => {
    const { keep, heard } = setup('already');
    await expect(keep()).resolves.toBe(false);
    expect(heard).not.toHaveBeenCalled();
  });

  it.each(['not_in_leave', 'closed', 'moved'])('a refusal (%s) announces nothing', async (no) => {
    const { keep, heard } = setup(no);
    await expect(keep()).rejects.toThrow();
    expect(heard).not.toHaveBeenCalled();
  });

  it('is what the route of «as usual» calls', () => {
    const provided = { provide: KeepInLeave, useClass: KeepAndTell };
    expect(Reflect.getMetadata('providers', StandInModule)).toContainEqual(provided);
  });
});
