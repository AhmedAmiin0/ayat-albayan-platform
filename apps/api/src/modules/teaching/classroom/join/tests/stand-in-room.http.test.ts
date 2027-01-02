import { SETTING_DEFAULTS } from '@ab/settings';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsService } from '@/common/settings/settings.service';
import {
  LESSON,
  LESSON_ID,
  LINK_TOKEN,
  linkRow,
  OPEN,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { LESSON_LINK_ID } from '@/modules/teaching/classroom/student-link/student-link.fakes';
import { classroomApp } from '@/modules/teaching/classroom/test-app';
import { participantRow } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { RoomPersonRepo } from '@/modules/teaching/classroom/moderation/room-person.repo';
import { SameHourLesson, SameHourRepo } from '@/modules/teaching/lesson-links/same-hour';
import { fakeDb } from '@/common/db/testing/fake-db';

// The academy's own room after a stand-in was given (docs/83 §5.7): the login `teacher` is away,
// `other` stands in, and the family still holds the link of the first lesson.

const NEW_ID = '00000000-0000-4000-8000-0000000000d3';
const ROOMS = {
  [LESSON_ID]: { ...LESSON, status: 'rescheduled' },
  [NEW_ID]: { ...LESSON, id: NEW_ID, teacher_id: 'other' },
};
/** The link staff sent for the first lesson, and the student's own row of this one. */
const SENT = { id: 'sent', student_id: null, sent_for_student_id: STUDENT_ID };
const OWN = { id: 'own', student_id: STUDENT_ID, sent_for_student_id: null };
const roomOf = (id: string) => `lesson-${id}`;

describe('the room of a lesson with a stand-in', () => {
  let h: Awaited<ReturnType<typeof classroomApp>>;
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: OPEN });
    h = await classroomApp();
  });
  afterAll(async () => {
    await h.app.close();
    vi.useRealTimers();
  });
  beforeEach(() => {
    h.reset();
    h.queries.lesson.mockImplementation(async (id: string) => Reflect.get(ROOMS, id) ?? null);
    h.queries.linkByHash.mockResolvedValue(linkRow({ student_id: STUDENT_ID }));
    h.queries.linkById.mockImplementation(async (id: string) =>
      linkRow({ id, lesson_id: NEW_ID, student_id: STUDENT_ID }),
    );
    part(true);
    const next = vi.spyOn(h.app.get(SameHourRepo, { strict: false }), 'next');
    next.mockImplementation(async (id) => (id === LESSON_ID ? NEW_ID : null));
  });

  const part = (on: boolean) => {
    const settings = h.app.get(SettingsService, { strict: false });
    const switches = { ...SETTING_DEFAULTS, hr_leave_lessons_enabled: on };
    vi.spyOn(settings, 'all').mockResolvedValue(switches);
  };
  const enter = (token: 'teacher' | 'other', id = NEW_ID) =>
    h.call({ method: 'POST', url: `/lessons/${id}/room/join`, token });
  const remove = (token: 'teacher' | 'other') =>
    h.call({
      method: 'POST',
      url: `/lessons/${NEW_ID}/room/participants/guest-0123456789ab/remove`,
      token,
    });

  it('the stand-in enters as its teacher and may end it for everyone', async () => {
    const res = await enter('other');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      role: 'teacher',
      room: roomOf(NEW_ID),
      end_opens_at: expect.any(String),
    });
  });

  it('the stand-in leads it: removes a person from the room', async () => {
    expect((await remove('other')).statusCode).toBeLessThan(300);
    expect(h.moderation.block).toHaveBeenCalled();
  });

  it.each([
    [SENT, OWN],
    [OWN, SENT],
  ])('removed once, by every link (%o first)', async (...data) => {
    vi.spyOn(h.app.get(SameHourRepo, { strict: false }), 'before').mockResolvedValue([
      { lesson_id: NEW_ID, earlier_id: LESSON_ID, hour_kept: true },
    ]);
    const two = [STUDENT_ID, 'another'].map((id) => ({
      ...{ student_id: id, student: { guardian_id: id } },
    }));
    const fake = fakeDb({ lesson_join_links: [{ data }], lesson_students: [{ data: two }] });
    const real = new RoomPersonRepo(fake.db, h.app.get(SameHourLesson, { strict: false }));
    h.persons.principalsOf.mockImplementation((id, who) => real.principalsOf(id, who));
    const entered = participantRow({ lesson_id: NEW_ID, join_link_id: SENT.id });
    h.moderation.participant.mockResolvedValue(entered);
    expect((await remove('other')).statusCode).toBeLessThan(300);
    expect(fake.argsOf('lesson_join_links', 'in')).toEqual(['lesson_id', [NEW_ID, LESSON_ID]]);
    const blocked = h.moderation.block.mock.calls.map(([block]) => block.principal.joinLinkId);
    expect(new Set(blocked)).toEqual(new Set([SENT.id, OWN.id]));
  });

  it('the teacher who is away neither enters nor leads it', async () => {
    expect([(await enter('teacher')).statusCode, (await remove('teacher')).statusCode]).toEqual([
      403, 403,
    ]);
    expect(h.moderation.block).not.toHaveBeenCalled();
  });

  it('the link the family already has opens the stand-in’s room', async () => {
    const res = await h.call({
      method: 'POST',
      url: `/public/join/${LINK_TOKEN}`,
      token: null,
      body: { name: 'سهيلة' },
    });
    expect(res.json()).toMatchObject({ role: 'guest', room: roomOf(NEW_ID) });
    expect(h.studentLinks.lessonLinkId).toHaveBeenCalledWith({
      lesson: expect.objectContaining({ id: NEW_ID, teacher_id: 'other' }),
      studentId: STUDENT_ID,
    });
    expect(h.queries.linkById).toHaveBeenCalledWith(LESSON_LINK_ID);
  });

  it('the teacher who is away does not wait alone in the room of the lesson that moved', async () => {
    const res = await enter('teacher', LESSON_ID);
    expect([res.statusCode, res.json()]).toEqual([
      410,
      expect.objectContaining({ code: 'join_closed' }),
    ]);
  });

  it('nothing took its place: the old room answers as before', async () => {
    vi.spyOn(h.app.get(SameHourRepo, { strict: false }), 'next').mockResolvedValue(null);
    expect((await enter('teacher', LESSON_ID)).statusCode).toBe(200);
  });

  it('the switch turned off: the same lessons answer as if no part was ever there', async () => {
    part(false);
    expect((await enter('teacher', LESSON_ID)).statusCode).toBe(200);
  });
});
