import type { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { LESSON } from '@/modules/teaching/classroom/classroom.fakes';
import { assertNotEnded, assertWindowOpen } from '@/modules/teaching/classroom/join/join-gate';

// The lesson runs 16:00-17:00 (classroom.fakes LESSON); its room was ended at 16:09.
const ENDED = { ...LESSON, room_ended_at: '2026-10-05T16:09:00.000Z' };
const bodyOf = (run: () => void) => {
  try {
    run();
  } catch (e) {
    return { status: (e as HttpException).getStatus(), body: (e as HttpException).getResponse() };
  }
  return null;
};

describe('410 lesson_ended says until when the teacher may reopen the room', () => {
  it('reopen_until is ends_at while the lesson time runs, with the server clock', () => {
    const now = new Date('2026-10-05T16:10:00.000Z');
    expect(bodyOf(() => assertNotEnded(ENDED, now))).toEqual({
      status: 410,
      body: {
        code: 'lesson_ended',
        message: 'lesson_ended',
        reopen_until: '2026-10-05T17:00:00.000Z',
        server_now: '2026-10-05T16:10:00.000Z',
      },
    });
  });

  it('null once ends_at has passed, or for a lesson that is no longer held', () => {
    const late = new Date('2026-10-05T17:20:00.000Z');
    expect(bodyOf(() => assertWindowOpen(ENDED, late))?.body).toMatchObject({ reopen_until: null });
    const moved = { ...ENDED, status: 'rescheduled' };
    const now = new Date('2026-10-05T16:10:00.000Z');
    expect(bodyOf(() => assertNotEnded(moved, now))?.body).toMatchObject({ reopen_until: null });
  });

  it('a room that is not ended passes', () => {
    expect(bodyOf(() => assertNotEnded(LESSON, new Date('2026-10-05T16:10:00Z')))).toBeNull();
  });
});
