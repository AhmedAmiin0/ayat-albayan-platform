import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import {
  ADMIN,
  ASSISTANT,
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

// The lesson runs 16:00-17:00 (classroom.fakes LESSON); OPEN is 16:05.
const join = (user = TEACHER, minutes?: number) => {
  const q = queries();
  const settings = readerOf(
    ClassroomSettings,
    minutes === undefined ? {} : { end_for_all_before_min: minutes },
  );
  return new RoomJoinService(
    rolesOf({ q }),
    admissionOf({ q, mod: moderation(), rec: recorder() }),
    settings,
  ).join({ user, lessonId: LESSON_ID }, OPEN);
};

describe('the join answer says when «إنهاء الحلقة للجميع» opens (rule 22)', () => {
  it.each([
    ['the teacher', TEACHER],
    ['an admin', ADMIN],
  ])('%s gets end_opens_at and the server clock', async (_who, user) => {
    await expect(join(user)).resolves.toMatchObject({
      end_opens_at: '2026-10-05T16:50:00.000Z',
      server_now: OPEN.toISOString(),
    });
  });

  it('the setting moves it', async () => {
    await expect(join(TEACHER, 25)).resolves.toMatchObject({
      end_opens_at: '2026-10-05T16:35:00.000Z',
    });
  });

  it('an assistant, who may not end the lesson, gets neither', async () => {
    const answer = await join(ASSISTANT);
    expect(answer).not.toHaveProperty('end_opens_at');
    expect(answer).not.toHaveProperty('server_now');
  });
});
