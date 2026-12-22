import type { HttpException } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN,
  ASSISTANT,
  GUARDIAN,
  LESSON,
  LESSON_ID,
  OTHER_TEACHER,
  queries,
  TEACHER,
} from '@/modules/teaching/classroom/classroom.fakes';
import { rolesOf } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import type { RoomReopenRepo } from '@/modules/teaching/classroom/live/room-reopen/room-reopen.repo';
import { RoomReopenService } from '@/modules/teaching/classroom/live/room-reopen/room-reopen.service';

// The lesson runs 16:00-17:00 (classroom.fakes LESSON); its room was ended at 16:09.
const NOW = new Date('2026-10-05T16:10:00.000Z');
const ENDED = { ...LESSON, room_ended_at: '2026-10-05T16:09:00.000Z' };
const STUDENT: AuthUser = {
  id: 'f0000000-0000-4000-8000-000000000007',
  email: null,
  role: 'student',
};
let q: ReturnType<typeof queries>;
let repo: { clear: ReturnType<typeof vi.fn>; endBeforeMin: ReturnType<typeof vi.fn> };
const reopen = (user = TEACHER, now = NOW) =>
  new RoomReopenService(rolesOf({ q }), repo as unknown as RoomReopenRepo).reopen(
    { user, lessonId: LESSON_ID },
    now,
  );
const refusal = async (p: Promise<unknown>) => {
  const e = (await p.catch((x: unknown) => x)) as HttpException;
  return { status: e.getStatus(), body: e.getResponse() };
};

beforeEach(() => {
  q = queries();
  q.lesson.mockResolvedValue(ENDED);
  repo = { clear: vi.fn().mockResolvedValue(true), endBeforeMin: vi.fn().mockResolvedValue(10) };
});

describe('«أعِد فتح الحلقة» (POST /lessons/:id/room/reopen)', () => {
  it.each([
    ['the lesson’s teacher', TEACHER],
    ['an admin', ADMIN],
  ])('%s clears room_ended_at and gets the room state back', async (_who, user) => {
    await expect(reopen(user)).resolves.toEqual({
      endedAt: null,
      reopened: true,
      end_opens_at: '2026-10-05T16:50:00.000Z',
      server_now: NOW.toISOString(),
    });
    expect(repo.clear).toHaveBeenCalledWith(LESSON_ID);
  });

  it.each([
    ['another teacher', OTHER_TEACHER],
    ['an assistant', ASSISTANT],
    ['a guardian', GUARDIAN],
    ['a student', STUDENT],
  ])('403 for %s, and nothing changes', async (_who, user) => {
    expect((await refusal(reopen(user))).status).toBe(403);
    expect(repo.clear).not.toHaveBeenCalled();
  });

  it('a room that is not ended answers 200 and changes nothing (idempotent)', async () => {
    q.lesson.mockResolvedValue(LESSON);
    await expect(reopen()).resolves.toMatchObject({ endedAt: null, reopened: false });
    expect(repo.clear).not.toHaveBeenCalled();
  });

  it('a lost race (another tap cleared it first) answers reopened false', async () => {
    repo.clear.mockResolvedValue(false);
    await expect(reopen()).resolves.toMatchObject({ endedAt: null, reopened: false });
  });

  it('409 reopen_closed at and after ends_at', async () => {
    for (const iso of ['2026-10-05T17:00:00Z', '2026-10-05T18:00:00Z']) {
      expect(await refusal(reopen(ADMIN, new Date(iso)))).toEqual({
        status: 409,
        body: { code: 'reopen_closed', message: 'reopen_closed' },
      });
    }
    expect(repo.clear).not.toHaveBeenCalled();
  });

  it.each(['cancelled_by_admin', 'rescheduled'])(
    '410 join_closed for a %s lesson',
    async (status) => {
      q.lesson.mockResolvedValue({ ...ENDED, status });
      expect(await refusal(reopen())).toEqual({
        status: 410,
        body: { code: 'join_closed', message: 'join_closed' },
      });
      expect(repo.clear).not.toHaveBeenCalled();
    },
  );
});
