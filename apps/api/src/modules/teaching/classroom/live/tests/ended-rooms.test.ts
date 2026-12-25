import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LESSON, LESSON_ID } from '@/modules/teaching/classroom/classroom.fakes';
import { EndedRooms } from '@/modules/teaching/classroom/live/ended-rooms';
import { lessonTarget } from '@/modules/teaching/classroom/recordings/recording-target';

const NOW = new Date('2026-10-05T17:00:20.000Z');
const ENDED = { ...LESSON, room_ended_at: '2026-10-05T17:00:00.000Z' };

function setup(lesson: typeof LESSON | null = ENDED, configured = true) {
  const lessons = { lesson: vi.fn().mockResolvedValue(lesson) };
  const closer = { configured, close: vi.fn().mockResolvedValue(true) };
  const meetings = { closeIfEnded: vi.fn().mockResolvedValue(undefined) };
  return { lessons, closer, meetings, rooms: new EndedRooms(lessons, closer, meetings) };
}

afterEach(() => void vi.restoreAllMocks());

describe('EndedRooms: a token outlives the end, and opens the room again', () => {
  it('a lesson ended for everyone is closed again', async () => {
    const t = setup();
    expect(await t.rooms.closedAgain(LESSON_ID, NOW)).toBe(true);
    expect(t.closer.close).toHaveBeenCalledWith(lessonTarget(LESSON_ID), NOW);
  });

  it.each([
    ['a running lesson', LESSON],
    ['a lesson that is not there', null],
  ])('%s is left alone', async (_what, lesson) => {
    const t = setup(lesson);
    expect(await t.rooms.closedAgain(LESSON_ID, NOW)).toBe(false);
    expect(t.closer.close).not.toHaveBeenCalled();
  });

  it('never throws: a failed read is an open lesson, a failed close is only logged', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const t = setup();
    t.closer.close.mockRejectedValue(new Error('agora 500'));
    expect(await t.rooms.closedAgain(LESSON_ID, NOW)).toBe(true);
    t.lessons.lesson.mockRejectedValue(new Error('db down'));
    expect(await t.rooms.closedAgain(LESSON_ID, NOW)).toBe(false);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('without a server there is nothing to close', async () => {
    const t = setup(ENDED, false);
    expect(await t.rooms.closedAgain(LESSON_ID, NOW)).toBe(true);
    expect(t.closer.close).not.toHaveBeenCalled();
  });

  it('a meeting is checked by its own rule', async () => {
    const t = setup();
    await t.rooms.meeting('m1', NOW);
    expect(t.meetings.closeIfEnded).toHaveBeenCalledWith('m1', NOW);
  });
});
