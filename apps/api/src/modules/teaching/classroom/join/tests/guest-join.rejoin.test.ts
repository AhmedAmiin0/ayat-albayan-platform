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
import { resolverOf } from '@/modules/teaching/classroom/join/family-link/family-link.fakes';
import { GuestJoinService } from '@/modules/teaching/classroom/join/guest-join.service';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import type {
  Inside,
  RoomPerson,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import {
  roomLesson,
  seat,
  TEACHER,
} from '@/modules/teaching/classroom/live/max-duration/tests/max-duration.fakes';
import {
  admissionOf,
  moderation,
  recorder,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';

// The student's connection dropped after the end (17:00): back by their link while the teacher
// keeps the room.
const AFTER = new Date('2026-10-05T17:10:00Z');
/** The student reached the room before the drop (by any of their links). */
const WAS_IN: RoomPerson[] = [{ student_id: STUDENT_ID }];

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
const inside = (people: readonly Inside[], entered: readonly RoomPerson[] = WAS_IN) =>
  mod.roomLessons.mockResolvedValue([
    roomLesson(LESSON_ID, { ends_at: LESSON.ends_at, inside: people, entered }),
  ]);

beforeEach(() => {
  q = queries();
  mod = moderation();
  q.linkByHash.mockResolvedValue(linkRow({ student_id: STUDENT_ID }));
});

describe("a student's lesson link after the end", () => {
  it('joins again while the teacher is inside, reading this lesson room only', async () => {
    inside([TEACHER]);
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'guest' });
    expect(mod.roomLessons).toHaveBeenCalledWith([LESSON_ID]);
  });

  it('is refused 403 outside_lesson_window with nobody inside, or no teacher', async () => {
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    inside([seat('guardian'), seat('assistant')]);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    expect(mod.addParticipant).not.toHaveBeenCalled();
  });

  it('is refused when the student never reached the room: a first join after the end', async () => {
    inside([TEACHER], []);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    inside([TEACHER], [{ student_id: 'another-student' }]);
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
  });

  it('is refused after the classroom window close, even with the teacher inside', async () => {
    inside([TEACHER]);
    expect(await refusal(join(CLOSED))).toMatchObject({ code: 'outside_lesson_window' });
  });

  it('a cancelled lesson or one ended for everyone stays closed, with no room read', async () => {
    inside([TEACHER]);
    q.lesson.mockResolvedValueOnce({ ...LESSON, status: 'cancelled_by_teacher' });
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'join_closed' });
    q.lesson.mockResolvedValueOnce({ ...LESSON, room_ended_at: '2026-10-05T17:05:00.000Z' });
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'lesson_ended' });
    expect(mod.roomLessons).not.toHaveBeenCalled();
  });
});

describe('a link staff sent for a student («أرسل رابط الحلقة»)', () => {
  beforeEach(() => {
    q.linkByHash.mockResolvedValue(linkRow({ sent_for_student_id: STUDENT_ID }));
  });

  it('is the student side: after the end, refused unless the teacher keeps the room', async () => {
    expect(await refusal(join(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    expect(mod.addParticipant).not.toHaveBeenCalled();
  });

  it('comes back while the teacher is inside when that student was in before', async () => {
    inside([TEACHER]);
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'guest' });
  });
});

describe('a guest link of no student after the end, as before', () => {
  it('keeps the classroom window and never reads the room', async () => {
    q.linkByHash.mockResolvedValue(linkRow());
    await expect(join(AFTER)).resolves.toMatchObject({ role: 'guest' });
    expect(mod.roomLessons).not.toHaveBeenCalled();
  });
});
