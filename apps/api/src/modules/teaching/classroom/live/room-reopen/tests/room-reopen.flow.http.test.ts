import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { JoinLesson } from '@/modules/teaching/classroom/classroom.repo';
import { LESSON, LESSON_ID, LINK_TOKEN } from '@/modules/teaching/classroom/classroom.fakes';
import { RoomCloser } from '@/modules/teaching/classroom/live/max-duration/room-closer';
import { classroomApp } from '@/modules/teaching/classroom/test-app';
import { LessonEndRepo } from '@/modules/teaching/classroom/live/lesson-end.repo';
import { RoomPresenceRepo } from '@/modules/teaching/classroom/live/room-presence.repo';
import { RoomReopenRepo } from '@/modules/teaching/classroom/live/room-reopen/room-reopen.repo';

// The lesson runs 16:00-17:00; the end opens at 16:50. One lesson row the repos write through.
const NOW = new Date('2026-10-05T16:52:00Z');
const end = `/lessons/${LESSON_ID}/end`;
const reopen = `/lessons/${LESSON_ID}/room/reopen`;
const teacherJoin = `/lessons/${LESSON_ID}/room/join`;
const familyJoin = `/public/join/${LINK_TOKEN}`;

describe('end → reopen → join → end again', () => {
  let h: Awaited<ReturnType<typeof classroomApp>>;
  let row: JoinLesson;
  let s: { stamp: ReturnType<typeof vi.spyOn>; clear: ReturnType<typeof vi.spyOn> };
  const post = (url: string, token: 'teacher' | 'admin' | 'other' | null = 'teacher') =>
    h.call({ method: 'POST', url, token, ...(token ? {} : { body: { name: 'سهيلة' } }) });
  beforeAll(async () => {
    h = await classroomApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    h.reset();
    row = { ...LESSON };
    h.queries.lesson.mockImplementation(async () => row);
    const ends = h.app.get(LessonEndRepo);
    vi.spyOn(ends, 'joinWindow').mockResolvedValue(DEFAULT_JOIN_WINDOW);
    vi.spyOn(h.app.get(RoomPresenceRepo), 'leaveAll').mockResolvedValue(undefined);
    vi.spyOn(h.app.get(RoomPresenceRepo), 'anyInside').mockResolvedValue(true);
    vi.spyOn(h.app.get(RoomCloser), 'close').mockResolvedValue(true);
    s = {
      stamp: vi.spyOn(ends, 'stamp').mockImplementation(async (_id: string, at: string) => {
        row = { ...row, room_ended_at: at };
        return at;
      }),
      clear: vi.spyOn(h.app.get(RoomReopenRepo), 'clear').mockImplementation(async () => {
        row = { ...row, room_ended_at: null };
        return true;
      }),
    };
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('after a reopen the teacher and the family join again, and the room ends again', async () => {
    expect((await post(end)).statusCode).toBe(200);
    expect((await post(teacherJoin)).json()).toMatchObject({ code: 'lesson_ended' });
    expect((await post(familyJoin, null)).json()).toMatchObject({
      code: 'lesson_ended',
      reopen_until: '2026-10-05T17:00:00.000Z',
    });
    const reopened = await post(reopen);
    expect([reopened.statusCode, reopened.json()]).toEqual([
      200,
      {
        endedAt: null,
        reopened: true,
        end_opens_at: '2026-10-05T16:50:00.000Z',
        server_now: NOW.toISOString(),
      },
    ]);
    expect((await post(teacherJoin)).statusCode).toBe(200);
    expect((await post(familyJoin, null)).statusCode).toBe(200);
    expect((await post(end, 'admin')).statusCode).toBe(200);
    expect(s.stamp).toHaveBeenCalledTimes(2);
  });

  it('403 for another teacher; 409 reopen_closed after the end of the lesson', async () => {
    row = { ...row, room_ended_at: '2026-10-05T16:51:00.000Z' };
    expect((await post(reopen, 'other')).statusCode).toBe(403);
    vi.setSystemTime(new Date('2026-10-05T17:01:00Z'));
    const late = await post(reopen, 'admin');
    expect([late.statusCode, late.json().code]).toEqual([409, 'reopen_closed']);
    expect(s.clear).not.toHaveBeenCalled();
  });
});
