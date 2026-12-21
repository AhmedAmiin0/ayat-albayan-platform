import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { L1, lessonRow, portalApp, S1 } from '@/modules/people/portal/portal.fakes';

// The family's way in on a platform lesson with meetings in the app: our classroom only, never
// the Meet link; after the end, back only while kept for someone who was in (docs/72 Part 7).
type App = Awaited<ReturnType<typeof portalApp>>;
const URL = `/portal/lessons/${L1}/join-target`;
const PLATFORM = { display_name_ar: 'أبرار', display_name_en: null, meeting_mode: 'platform' };
const SETTINGS = {
  meeting_link_auto: false,
  trial_lessons_platform: false,
  join_opens_before_min: 10,
  join_closes_after_min: 120,
  family_meetings_in_app: true,
};
const ROOM = { id: L1, ends_at: '2026-10-27T16:30:00.000Z', room_ended_at: null };
const TEACHER = [{ role: 'teacher' as const, link: null }];

describe('GET /portal/lessons/:lessonId/join-target: the classroom way, after the end', () => {
  let t: App;
  beforeAll(async () => {
    t = await portalApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-27T16:40:00.000Z'));
    t.join.oneOfAny.mockResolvedValue({ studentId: S1, lesson: lessonRow({ teacher: PLATFORM }) });
    t.lessons.readSettings.mockResolvedValue(SETTINGS);
  });
  afterEach(() => vi.useRealTimers());

  it('our classroom again while the teacher keeps the room for the student who was in', async () => {
    const alone = (await t.call('GET', URL, 'guardianA')).json();
    expect([alone.state, alone.url]).toEqual(['ended', null]);
    const entered = [{ student_id: S1 }];
    const held = { ...ROOM, status: 'completed' as const, inside: TEACHER, entered };
    t.join.roomLessons.mockResolvedValueOnce([held]);
    const back = (await t.call('GET', URL, 'guardianA')).json();
    expect([back.state, String(back.url)]).toEqual(['open', expect.stringMatching(/\/join\/.+/)]);
    expect(t.join.roomLessons).toHaveBeenLastCalledWith([L1]);
  });

  it('a lesson auto-held after the end is still signed, so the way back is never lost', async () => {
    const entered = [{ student_id: S1 }];
    const held = { ...ROOM, status: 'completed' as const, inside: TEACHER, entered };
    t.join.roomLessons.mockResolvedValueOnce([held]);
    await t.call('GET', URL, 'guardianA');
    const statuses = ['scheduled', 'confirmed', 'completed', 'late', 'no_show'];
    expect(t.classroom.lessonsAhead).toHaveBeenCalledWith(S1, expect.any(Date), statuses);
  });

  it('a student who never reached the room: ended, no link, the teacher inside or not', async () => {
    const fresh = { ...ROOM, status: 'confirmed' as const, inside: TEACHER, entered: [] };
    t.join.roomLessons.mockResolvedValueOnce([fresh]);
    const res = (await t.call('GET', URL, 'guardianA')).json();
    expect([res.state, res.url]).toEqual(['ended', null]);
  });

  it('a guardian whose own login was in: the same way back as the student (one family side)', async () => {
    const held = { ...ROOM, status: 'completed' as const, inside: TEACHER };
    t.join.roomLessons.mockResolvedValueOnce([{ ...held, entered: [{ user_id: 'g-a' }] }]);
    expect((await t.call('GET', URL, 'guardianA')).json().state).toBe('open');
    t.join.roomLessons.mockResolvedValueOnce([{ ...held, entered: [{ user_id: 'g-b' }] }]);
    expect((await t.call('GET', URL, 'guardianA')).json().state).toBe('ended');
  });

  it('a failed presence read: ended with no link, never a 500', async () => {
    t.join.roomLessons.mockRejectedValueOnce(new Error('db down'));
    const res = await t.call('GET', URL, 'guardianA');
    expect([res.statusCode, res.json().state, res.json().url]).toEqual([200, 'ended', null]);
  });
});
