import type { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { ADMIN, LESSON_ID, queries, TEACHER } from '@/modules/teaching/classroom/classroom.fakes';
import type { RoomCloser } from '@/modules/teaching/classroom/live/max-duration/room-closer';
import { rolesOf } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import type { LessonEndRepo } from '@/modules/teaching/classroom/live/lesson-end.repo';
import { LessonEndService } from '@/modules/teaching/classroom/live/lesson-end.service';
import type { RoomPresenceRepo } from '@/modules/teaching/classroom/live/room-presence.repo';

// The lesson runs 16:00-17:00 (classroom.fakes LESSON).
const stamp = vi.fn(async (_id: string, at: string) => at);
const endBeforeMin = vi.fn();
const service = () =>
  new LessonEndService(
    rolesOf({ q: queries() }),
    {
      stamp,
      endBeforeMin,
      joinWindow: async () => DEFAULT_JOIN_WINDOW,
    } as unknown as LessonEndRepo,
    { leaveAll: vi.fn(), anyInside: async () => true } as unknown as RoomPresenceRepo,
    { configured: false, close: vi.fn() } as unknown as RoomCloser,
  );
const endAt = (iso: string, user = TEACHER) =>
  service().end({ user, lessonId: LESSON_ID }, new Date(iso));
const refusal = async (p: Promise<unknown>) => {
  const e = (await p.catch((x: unknown) => x)) as HttpException;
  return { status: e.getStatus(), body: e.getResponse() };
};

beforeEach(() => {
  stamp.mockClear();
  endBeforeMin.mockResolvedValue(10);
});

describe('«إنهاء الحلقة للجميع» opens only near the end (settings.end_for_all_before_min)', () => {
  it.each([
    ['the teacher', TEACHER],
    ['an admin', ADMIN],
  ])('%s is refused 403 end_not_open_yet with opens_at before ends_at − N', async (_who, user) => {
    for (const iso of ['2026-10-05T15:57:00Z', '2026-10-05T16:09:00Z', '2026-10-05T16:49:59Z']) {
      expect(await refusal(endAt(iso, user))).toEqual({
        status: 403,
        body: {
          code: 'end_not_open_yet',
          message: 'end_not_open_yet',
          opens_at: '2026-10-05T16:50:00.000Z',
        },
      });
    }
    expect(stamp).not.toHaveBeenCalled();
  });

  it('ends from that instant on', async () => {
    await expect(endAt('2026-10-05T16:50:00Z')).resolves.toMatchObject({
      endedAt: '2026-10-05T16:50:00.000Z',
      reopen_until: '2026-10-05T17:00:00.000Z',
    });
    expect(stamp).toHaveBeenCalledTimes(1);
  });

  it('the setting changes N: 40 minutes opens the end at 16:20', async () => {
    endBeforeMin.mockResolvedValue(40);
    await expect(endAt('2026-10-05T16:25:00Z', ADMIN)).resolves.toMatchObject({
      endedAt: '2026-10-05T16:25:00.000Z',
    });
    expect(await refusal(endAt('2026-10-05T16:19:00Z'))).toMatchObject({
      body: { opens_at: '2026-10-05T16:20:00.000Z' },
    });
  });
});
