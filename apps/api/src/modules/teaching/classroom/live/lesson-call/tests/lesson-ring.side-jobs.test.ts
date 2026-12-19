import { describe, expect, it, vi } from 'vitest';
import type { EventListeners } from '@/common/infra/domain-events';
import { LessonCallMissedJob } from '@/modules/teaching/classroom/live/lesson-call/ending/lesson-call-missed.job';
import type { LessonRingEnder } from '@/modules/teaching/classroom/live/lesson-call/ending/lesson-ring.ender';
import { LessonRingListener } from '@/modules/teaching/classroom/live/lesson-call/ending/lesson-ring.listener';
import { LESSON_ID } from './lesson-call.builder';

describe('LessonCallMissedJob', () => {
  it('one pass answers how many rings it marked missed; a failure is logged, never thrown', async () => {
    const expire = vi.fn().mockResolvedValueOnce(2).mockRejectedValueOnce(new Error('db down'));
    const job = new LessonCallMissedJob({ expire } as unknown as LessonRingEnder);
    const now = new Date('2026-10-05T16:11:00Z');
    expect(await job.runOnce(now)).toBe(2);
    expect(expire).toHaveBeenCalledWith(now);
    expect(await job.runOnce(now)).toBeNull();
  });
});

describe('LessonRingListener', () => {
  it('lesson_room.ended (the end for everyone) cancels the lesson’s rings', async () => {
    const register = vi.fn();
    const lessonEnded = vi.fn(async () => undefined);
    const listener = new LessonRingListener(
      { register } as unknown as EventListeners,
      { lessonEnded } as unknown as LessonRingEnder,
    );
    listener.onModuleInit();
    const handlers = register.mock.calls[0]?.[0] as Record<string, (e: unknown) => Promise<void>>;
    expect(Object.keys(handlers)).toEqual(['lesson_room.ended']);
    await handlers['lesson_room.ended']?.({ payload: { lesson_id: LESSON_ID } });
    expect(lessonEnded).toHaveBeenCalledWith(LESSON_ID);
  });
});
