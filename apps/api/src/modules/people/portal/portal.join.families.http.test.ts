import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalOneLesson } from './lessons/portal-lessons.repo';
import { L1, lessonRow, portalApp, S1 } from './portal.fakes';
import { attendee } from './portal.family.fakes';

// The report of another family's child closes a lesson that is still running: this family's child
// may come back to the room after a lost connection, until its own report is sent.
const LESSON = `/portal/students/${S1}/lessons/${L1}`;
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

  it('the lessons answer names the way in only for that child, with no new key', async () => {
    const two = [{ student_id: S1 }, { student_id: 'other' }];
    const row = lessonRow({ teacher: PLATFORM, status: 'completed', lesson_students: two });
    const wayIn = async () => {
      t.lessons.ahead.mockResolvedValueOnce([row]);
      const res = await t.call('GET', `/portal/students/${S1}/lessons`, 'guardianA');
      return res.json().lessons[0];
    };
    t.returns.of.mockResolvedValueOnce(new Set([L1]));
    const back = await wayIn();
    const over = await wayIn();
    expect([back.way_in, over.way_in]).toEqual(['classroom', 'none']);
    expect(Object.keys(back)).toEqual(Object.keys(over));
    expect(t.returns.of).toHaveBeenCalledWith({
      ...{ rows: [row], studentId: S1 },
      now: new Date('2026-10-27T16:10:00.000Z'),
    });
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
});
