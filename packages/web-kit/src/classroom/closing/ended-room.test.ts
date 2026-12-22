import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@ab/web-kit/lib/http/api';
import { endedRoomOf, staffEndedRoom } from './closing-kinds';

const reopen = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock('@ab/web-kit/classroom/api/moderation-api', async (orig) => ({
  ...(await orig<object>()),
  reopenLesson: reopen,
}));

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const ENDS = '2026-10-05T17:00:00.000Z';

describe('the ended screen’s reopen window', () => {
  it('staff: a 410 lesson_ended join gives the reopen window and the lesson’s reopen', async () => {
    const body = { code: 'lesson_ended', reopen_until: ENDS, may_reopen: true };
    const ended = staffEndedRoom(new ApiError(410, body), LESSON);
    expect(ended).toMatchObject({ reopenUntil: ENDS, lessonId: LESSON });
    await ended?.reopen?.();
    expect(reopen).toHaveBeenCalledWith(LESSON);
  });

  it('staff: a joiner the server does not name as a reopener (an assistant) gets the retry', () => {
    const body = { code: 'lesson_ended', reopen_until: ENDS, may_reopen: false };
    expect(staffEndedRoom(new ApiError(410, body), LESSON)).toEqual({
      reopenUntil: ENDS,
      lessonId: LESSON,
      reopen: null,
    });
    const older = { code: 'lesson_ended', reopen_until: ENDS };
    expect(staffEndedRoom(new ApiError(410, older), LESSON)?.reopen).toBeNull();
  });

  it('staff: after the lesson time the page keeps its notice, not the ended screen', () => {
    const body = { code: 'lesson_ended', reopen_until: null, may_reopen: true };
    expect(staffEndedRoom(new ApiError(410, body), LESSON)).toBeNull();
  });

  it('staff: any other refusal is not an ended room', () => {
    expect(staffEndedRoom(new ApiError(410, { code: 'join_closed' }), LESSON)).toBeNull();
    expect(staffEndedRoom(new Error('x'), LESSON)).toBeNull();
  });

  it('family: the room’s lesson and its window, never a reopen', () => {
    expect(endedRoomOf(`lesson-${LESSON}`, ENDS)).toEqual({
      reopenUntil: ENDS,
      lessonId: LESSON,
      reopen: null,
    });
    expect(endedRoomOf('meeting-x', undefined)).toMatchObject({
      reopenUntil: null,
      lessonId: null,
    });
  });
});
