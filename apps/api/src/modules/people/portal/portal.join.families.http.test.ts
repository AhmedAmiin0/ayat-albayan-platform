import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalOneLesson } from './lessons/portal-lessons.repo';
import { L1, lessonRow, portalApp, S1 } from './portal.fakes';
import { attendee } from './portal.family.fakes';
import { SameHourJoinRepo } from './join';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';

// The report of another family's child closes a lesson that is still running: this family's child
// may come back to the room after a lost connection, until its own report is sent.
const LESSON = `/portal/students/${S1}/lessons/${L1}`;
const L2 = 'e1000000-0000-4000-8000-000000000002';
const PLATFORM = { display_name_ar: 'أبرار', display_name_en: null, meeting_mode: 'platform' };
const told = (guardian_id: string) =>
  attendee('other', { attendance: 'on_time', student: { guardian_id } });

describe('a lesson of two families that the other report closed', () => {
  let t: Awaited<ReturnType<typeof portalApp>>;
  beforeAll(async () => {
    t = await portalApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-27T16:10:00.000Z') });
  });

  const closed = (everybody: PortalOneLesson['everybody']) =>
    t.lessons.one.mockResolvedValue(
      lessonRow({ teacher: PLATFORM, status: 'completed', everybody }),
    );
  const statuses = async () => [
    (await t.call('POST', `${LESSON}/join`, 'guardianA')).statusCode,
    (await t.call('POST', `${LESSON}/room-link`, 'guardianA')).statusCode,
  ];

  it('the child without a report enters, by the app and by the browser link', async () => {
    closed([attendee(S1), told('g-b')]);
    expect(await statuses()).toEqual([200, 200]);
    vi.useRealTimers();
  });

  it('410 as before once the own report is sent, for siblings and for a child alone', async () => {
    for (const everybody of [
      [attendee(S1, { attendance: 'absent' }), told('g-b')],
      [attendee(S1), told('g-a')],
      [attendee(S1)],
    ]) {
      closed(everybody);
      expect(await statuses()).toEqual([410, 410]);
    }
    expect(t.admission.admit).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('a stand-in holds it: the link of the first lesson leads back to the running one', async () => {
    const held = lessonRow({
      ...{ id: L2, teacher: PLATFORM, status: 'completed' as const },
      everybody: [attendee(S1), told('g-b')],
    });
    const moved = { ...held, id: L1, status: 'rescheduled' as const };
    const found = [moved, held].map((lesson) => ({ data: [{ student_id: S1, lesson }] }));
    const { db } = fakeDb({ lesson_students: found });
    const sameHour = { after: async () => L2 } as unknown as SameHourLesson;
    const links = new SameHourJoinRepo(db, sameHour);
    t.join.oneOfAny.mockImplementationOnce(() =>
      links.oneOfAny({ studentIds: [S1], lessonId: L1 }),
    );
    const target = await t.call('GET', `/portal/lessons/${L1}/join-target`, 'guardianA');
    expect(target.json()).toMatchObject({ lesson_id: L2, student_id: S1, state: 'open' });

    t.lessons.one.mockImplementation(async ({ lessonId }) => (lessonId === L2 ? held : moved));
    const ahead = await t.classroom.lessonsAhead();
    t.classroom.lessonsAhead.mockResolvedValue(ahead.map((lesson) => ({ ...lesson, id: L2 })));
    const enter = (id: string) =>
      t.call('POST', `/portal/students/${S1}/lessons/${id}/join`, 'guardianA');
    expect((await enter(target.json().lesson_id)).statusCode).toBe(200);
    expect(t.admission.admit).toHaveBeenCalledWith(
      expect.objectContaining({ lessonId: L2 }),
      expect.any(Date),
    );
    expect((await enter(L1)).json().code).toBe('join_closed');
    vi.useRealTimers();
  });
});
