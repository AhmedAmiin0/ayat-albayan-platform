import type { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import {
  CLOSED,
  LESSON,
  LESSON_ID,
  LINK_TOKEN,
  linkRow,
  queries,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { resolverOf } from '@/modules/teaching/classroom/family-link/family-link.fakes';
import { GuestJoinService } from '@/modules/teaching/classroom/join/guest-join.service';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import type { Inside } from '@/modules/teaching/classroom/max-duration/kept-rooms.types';
import {
  admissionOf,
  moderation,
  recorder,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';

// The student's connection dropped after the end (17:00): back by their link while the teacher
// keeps the room.
const AFTER = new Date('2026-10-05T17:10:00Z');
const TEACHER_IN: Inside = { role: 'teacher', link: null };

let q: ReturnType<typeof queries>;
let mod: ReturnType<typeof moderation>;
const service = () =>
  new GuestJoinService(
    q as unknown as ClassroomRepo,
    new PublicJoinLimit(),
    admissionOf({ q, mod, rec: recorder() }),
    resolverOf(q),
  );
const join = (now: Date) =>
  service().join({ linkToken: LINK_TOKEN, ip: '9.9.9.9', body: { name: 'سهيلة' } }, now);
const refusal = async (p: Promise<unknown>) =>
  ((await p.catch((e: unknown) => e)) as HttpException).getResponse();
const inside = (people: readonly Inside[]) => {
  const room = { id: LESSON_ID, ends_at: LESSON.ends_at, room_ended_at: null, inside: people };
  mod.roomLessons.mockResolvedValue([{ ...room, status: 'scheduled' }]);
};

beforeEach(() => {
  q = queries();
  mod = moderation();
  q.linkByHash.mockResolvedValue(linkRow({ student_id: STUDENT_ID }));
});

describe("a student's lesson link after the end", () => {
  it('joins again while the teacher is inside, reading this lesson room only', async () => {
    inside([TEACHER_IN]);
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'guest' });
    expect(mod.roomLessons).toHaveBeenCalledWith([LESSON_ID]);
  });

  it('is refused 403 outside_lesson_window with nobody inside, or no teacher', async () => {
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    inside([{ role: 'guardian', link: null }, { role: 'assistant', link: null }]);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    expect(mod.addParticipant).not.toHaveBeenCalled();
  });

  it('is refused after the classroom window close, even with the teacher inside', async () => {
    inside([TEACHER_IN]);
    expect(await refusal(join(CLOSED))).toMatchObject({ code: 'outside_lesson_window' });
  });

  it('a cancelled lesson or one ended for everyone stays closed, with no room read', async () => {
    inside([TEACHER_IN]);
    q.lesson.mockResolvedValueOnce({ ...LESSON, status: 'cancelled_by_teacher' });
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'join_closed' });
    q.lesson.mockResolvedValueOnce({ ...LESSON, room_ended_at: '2026-10-05T17:05:00.000Z' });
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'lesson_ended' });
    expect(mod.roomLessons).not.toHaveBeenCalled();
  });
});

describe('a guest link of no student after the end, as before', () => {
  it('keeps the classroom window and never reads the room', async () => {
    q.linkByHash.mockResolvedValue(linkRow());
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'guest' });
    expect(mod.roomLessons).not.toHaveBeenCalled();
  });
});
