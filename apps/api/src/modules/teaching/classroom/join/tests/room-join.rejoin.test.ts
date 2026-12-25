import type { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import {
  ASSISTANT,
  CLOSED,
  decode,
  LESSON,
  LESSON_ID,
  queries,
  TEACHER,
} from '@/modules/teaching/classroom/classroom.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { RoomJoinService } from '@/modules/teaching/classroom/join/room-join.service';
import type {
  Inside,
  RoomPerson,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import {
  roomLesson,
  seat,
  STUDENT,
} from '@/modules/teaching/classroom/live/max-duration/tests/max-duration.fakes';
import {
  admissionOf,
  moderation,
  recorder,
  rolesOf,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';

// The teacher's connection dropped after the end (17:00): back while a student keeps the room.
const AFTER = new Date('2026-10-05T17:10:00Z');
/** The teacher's own login reached the room before the drop. */
const WAS_IN: RoomPerson[] = [{ user_id: TEACHER.id }];

let q: ReturnType<typeof queries>;
let mod: ReturnType<typeof moderation>;
const service = () =>
  new RoomJoinService(
    rolesOf({ q }),
    admissionOf({ q, mod, rec: recorder() }),
    readerOf(ClassroomSettings),
  );
const join = (now: Date, user = TEACHER) => service().join({ user, lessonId: LESSON_ID }, now);
const refusal = async (p: Promise<unknown>) =>
  ((await p.catch((e: unknown) => e)) as HttpException).getResponse();
const inside = (people: readonly Inside[], entered: readonly RoomPerson[] = WAS_IN) =>
  mod.roomLessons.mockResolvedValue([
    roomLesson(LESSON_ID, { ends_at: LESSON.ends_at, inside: people, entered }),
  ]);
/** The seconds a minted token may still connect for (its exp claim). */
const lifeOf = (token: string, now: Date): number =>
  decode(token).exp - Math.floor(now.getTime() / 1000);

beforeEach(() => {
  q = queries();
  mod = moderation();
});

describe('the teacher after the end of the lesson', () => {
  it('joins again while a student is inside, reading this lesson room only', async () => {
    inside([STUDENT]);
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'teacher' });
    expect(mod.roomLessons).toHaveBeenCalledWith([LESSON_ID]);
  });

  it('a guardian inside counts as the student side', async () => {
    inside([seat('guardian')]);
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'teacher' });
  });

  it('is refused 403 outside_lesson_window with nobody inside, or only other staff', async () => {
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    inside([seat('assistant'), seat('admin')]);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    expect(mod.addParticipant).not.toHaveBeenCalled();
  });

  it('is refused when this login never reached the room: a first join after the end', async () => {
    inside([STUDENT], []);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    inside([STUDENT], [{ user_id: 'another-teacher-login' }]);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    expect(mod.addParticipant).not.toHaveBeenCalled();
  });

  it('is refused after the classroom window close, even with a student inside', async () => {
    inside([STUDENT]);
    expect(await refusal(join(CLOSED))).toMatchObject({ code: 'outside_lesson_window' });
  });

  it('a lesson ended for everyone stays closed: 410 lesson_ended, no room read', async () => {
    inside([STUDENT]);
    q.lesson.mockResolvedValue({ ...LESSON, room_ended_at: '2026-10-05T17:05:00.000Z' });
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'lesson_ended' });
    expect(mod.roomLessons).not.toHaveBeenCalled();
  });
});

describe('the teacher token after the end', () => {
  it('connects only until the classroom window close (19:00), not for four hours', async () => {
    inside([STUDENT]);
    const { token } = await join(AFTER);
    expect(lifeOf(token, AFTER)).toBe(110 * 60);
  });

  it('inside the lesson window the lifetime stays the default four hours', async () => {
    const during = new Date('2026-10-05T16:20:00Z');
    const { token } = await join(during);
    expect(lifeOf(token, during)).toBe(4 * 3600);
  });
});

describe('everyone else after the end, as before', () => {
  it('an assistant keeps the classroom window and never reads the room', async () => {
    await expect(join(AFTER, ASSISTANT)).resolves.toMatchObject({ role: 'assistant' });
    expect(mod.roomLessons).not.toHaveBeenCalled();
  });
});
