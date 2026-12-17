import type { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  CLOSED,
  CONFIG,
  LESSON,
  LESSON_ID,
  queries,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { familyLinks } from '@/modules/teaching/classroom/family-link/family-link.fakes';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import type { Inside } from '@/modules/teaching/classroom/max-duration/kept-rooms.types';
import {
  admissionOf,
  moderation,
  recorder,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';
import {
  STUDENT_TOKEN,
  studentLinkQueries,
} from '@/modules/teaching/classroom/student-link/student-link.fakes';
import type { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';
import { StudentLinkService } from '@/modules/teaching/classroom/student-link/student-link.service';

// After the end (17:00) the student side may come back while the teacher keeps the room.
const AFTER = new Date('2026-10-05T17:10:00Z');
const TEACHER_IN: Inside = { role: 'teacher', link: null };

let q: ReturnType<typeof studentLinkQueries>;
let mod: ReturnType<typeof moderation>;
const service = () =>
  new StudentLinkService(
    q as unknown as StudentLinkRepo,
    new PublicJoinLimit(),
    admissionOf({ q: queries(), mod, rec: recorder(), config: CONFIG }),
    familyLinks(),
  );
const byLink = (now: Date) =>
  service().join({ token: STUDENT_TOKEN, ip: '9.9.9.9', body: {} }, now);
const guardian = { lessonId: LESSON_ID, studentId: STUDENT_ID, profileId: 'g-1' };
const byPortal = (now: Date, role?: 'guardian') => service().portalJoin({ ...guardian, role }, now);
const refusal = async (p: Promise<unknown>) =>
  ((await p.catch((e: unknown) => e)) as HttpException).getResponse();
const inside = (people: readonly Inside[]) => {
  const room = { id: LESSON_ID, ends_at: LESSON.ends_at, room_ended_at: null, inside: people };
  mod.roomLessons.mockResolvedValue([{ ...room, status: 'scheduled' }]);
};

beforeEach(() => {
  q = studentLinkQueries();
  mod = moderation();
});

describe("the student's own link after the end", () => {
  it('joins again while the teacher is inside, reading this lesson room only', async () => {
    inside([TEACHER_IN]);
    await expect(byLink(AFTER)).resolves.toMatchObject({ role: 'guest' });
    expect(mod.roomLessons).toHaveBeenCalledWith([LESSON_ID]);
  });

  it('is refused 403 outside_lesson_window with nobody inside, or no teacher', async () => {
    expect(await refusal(byLink(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    inside([{ role: 'assistant', link: null }]);
    expect(await refusal(byLink(AFTER))).toMatchObject({ code: 'outside_lesson_window' });
    expect(mod.addParticipant).not.toHaveBeenCalled();
  });
});

describe('the family portal join after the end', () => {
  it('the guardian and the student come back while the teacher is inside', async () => {
    inside([TEACHER_IN]);
    await expect(byPortal(AFTER, 'guardian')).resolves.toMatchObject({ role: 'guardian' });
    await expect(byPortal(AFTER)).resolves.toMatchObject({ role: 'guest' });
  });

  it('is refused with nobody inside, and after the classroom window close', async () => {
    expect(await refusal(byPortal(AFTER, 'guardian'))).toMatchObject({
      code: 'outside_lesson_window',
    });
    inside([TEACHER_IN]);
    expect(await refusal(byPortal(CLOSED))).toMatchObject({ code: 'outside_lesson_window' });
  });
});
