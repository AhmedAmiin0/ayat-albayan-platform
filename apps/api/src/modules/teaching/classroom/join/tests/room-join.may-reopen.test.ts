import type { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import {
  ADMIN,
  ASSISTANT,
  LESSON,
  LESSON_ID,
  OPEN,
  queries,
  TEACHER,
} from '@/modules/teaching/classroom/classroom.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { RoomJoinService } from '@/modules/teaching/classroom/join/room-join.service';
import {
  admissionOf,
  moderation,
  recorder,
  rolesOf,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';

// The lesson runs 16:00-17:00 (classroom.fakes LESSON); OPEN is 16:05, the room ended at 16:04.
const refusalOf = async (user: typeof TEACHER) => {
  const q = queries();
  q.lesson.mockResolvedValue({ ...LESSON, room_ended_at: '2026-10-05T16:04:00.000Z' });
  const service = new RoomJoinService(
    rolesOf({ q }),
    admissionOf({ q, mod: moderation(), rec: recorder() }),
    readerOf(ClassroomSettings, {}),
  );
  const e = await service.join({ user, lessonId: LESSON_ID }, OPEN).catch((x: unknown) => x);
  return { status: (e as HttpException).getStatus(), body: (e as HttpException).getResponse() };
};

describe('410 lesson_ended of a signed-in join says whether this joiner may reopen', () => {
  it.each([
    ['the teacher', TEACHER],
    ['an admin', ADMIN],
  ])('%s may', async (_who, user) => {
    await expect(refusalOf(user)).resolves.toMatchObject({
      status: 410,
      body: { code: 'lesson_ended', may_reopen: true, reopen_until: '2026-10-05T17:00:00.000Z' },
    });
  });

  it('an assistant may not, so the ended screen offers the retry', async () => {
    await expect(refusalOf(ASSISTANT)).resolves.toMatchObject({
      status: 410,
      body: { code: 'lesson_ended', may_reopen: false },
    });
  });
});
