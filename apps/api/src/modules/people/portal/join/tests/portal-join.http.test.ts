import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { L1, lessonRow, portalApp, S1, S3 } from '@/modules/people/portal/portal.fakes';

type App = Awaited<ReturnType<typeof portalApp>>;
const URL = `/portal/lessons/${L1}/join-target`;
const MEET = 'https://meet.example.org/abc';
const PLATFORM = { display_name_ar: 'أبرار', display_name_en: null, meeting_mode: 'platform' };
const SETTINGS = {
  meeting_link_auto: false,
  join_opens_before_min: 10,
  join_closes_after_min: 120,
};
const platformLesson = () => ({ studentId: S1, lesson: lessonRow({ teacher: PLATFORM }) });
const OPEN_AT = '2026-10-27T15:50:00.000Z';

describe('GET /portal/lessons/:lessonId/join-target', () => {
  let t: App;
  beforeAll(async () => {
    t = await portalApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(OPEN_AT));
    t.join.oneOfAny.mockResolvedValue({ studentId: S1, lesson: lessonRow() });
    t.lessons.readSettings.mockResolvedValue({ ...SETTINGS, family_meetings_in_app: false });
  });
  afterEach(() => vi.useRealTimers());

  it('the guardian of the lesson, inside the window: the stored Meet link and server_now', async () => {
    const res = await t.call('GET', URL, 'guardianA');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      lesson_id: L1,
      student_id: S1,
      tz: 'Africa/Cairo',
      starts_at: '2026-10-27T16:00:00.000Z',
      ends_at: '2026-10-27T16:30:00.000Z',
      opens_at: '2026-10-27T15:45:00.000Z',
      state: 'open',
      url: MEET,
      server_now: OPEN_AT,
    });
    const ids = [S1, expect.any(String)];
    expect(t.join.oneOfAny).toHaveBeenCalledWith({ studentIds: ids, lessonId: L1 });
    expect(t.join.oneOfAny).toHaveBeenCalledTimes(1);
  });

  it('before the window: early, no url, server_now present', async () => {
    vi.setSystemTime(new Date('2026-10-27T15:00:00.000Z'));
    const body = (await t.call('GET', URL, 'guardianA')).json();
    expect([body.state, body.url, body.server_now]).toEqual([
      'early',
      null,
      '2026-10-27T15:00:00.000Z',
    ]);
  });

  it('after the end and for a cancelled lesson: no url', async () => {
    vi.setSystemTime(new Date('2026-10-27T16:31:00.000Z'));
    expect((await t.call('GET', URL, 'guardianA')).json()).toMatchObject({
      state: 'ended',
      url: null,
    });
    vi.setSystemTime(new Date(OPEN_AT));
    const cancelled = lessonRow({ status: 'cancelled_by_admin' });
    t.join.oneOfAny.mockResolvedValueOnce({ studentId: S1, lesson: cancelled });
    expect((await t.call('GET', URL, 'guardianA')).json()).toMatchObject({
      state: 'cancelled',
      url: null,
    });
  });

  it('the student login of the lesson gets 200 through its own id only', async () => {
    const res = await t.call('GET', URL, 'student1');
    expect([res.statusCode, res.json().url]).toEqual([200, MEET]);
    expect(t.join.oneOfAny).toHaveBeenCalledWith({ studentIds: [S1], lessonId: L1 });
  });

  it('another family or an unknown lesson: the same 404 lesson_not_found', async () => {
    t.join.oneOfAny.mockResolvedValueOnce(null);
    const res = await t.call('GET', URL, 'guardianB');
    expect([res.statusCode, res.json().code]).toEqual([404, 'lesson_not_found']);
    expect(t.join.oneOfAny).toHaveBeenCalledWith({ studentIds: [S3], lessonId: L1 });
  });

  it('staff are 403; signed out is 401; a malformed id is 400', async () => {
    expect((await t.call('GET', URL, 'admin')).statusCode).toBe(403);
    expect((await t.call('GET', URL)).statusCode).toBe(401);
    expect((await t.call('GET', '/portal/lessons/nope/join-target', 'guardianA')).statusCode).toBe(
      400,
    );
    expect(t.join.oneOfAny).not.toHaveBeenCalled();
  });

  it('a platform lesson with the setting off keeps its Meet link; no classroom link', async () => {
    t.join.oneOfAny.mockResolvedValueOnce(platformLesson());
    expect((await t.call('GET', URL, 'guardianA')).json().url).toBe(MEET);
    expect(t.classroom.lessonsAhead).not.toHaveBeenCalled();
  });

  it('a platform lesson with meetings in the app on: our signed classroom link while open', async () => {
    t.lessons.readSettings.mockResolvedValue({ ...SETTINGS, family_meetings_in_app: true });
    t.join.oneOfAny.mockResolvedValue(platformLesson());
    const url = String((await t.call('GET', URL, 'guardianA')).json().url);
    expect(url).toMatch(/^https?:\/\/.+\/join\/.+/);
    vi.setSystemTime(new Date('2026-10-27T15:00:00.000Z'));
    expect((await t.call('GET', URL, 'guardianA')).json()).toMatchObject({
      state: 'early',
      url: null,
    });
    expect(t.classroom.lessonsAhead).toHaveBeenCalledTimes(1);
  });

  it('after the end, our classroom again while the teacher keeps the room (docs/72)', async () => {
    t.lessons.readSettings.mockResolvedValue({ ...SETTINGS, family_meetings_in_app: true });
    t.join.oneOfAny.mockResolvedValue(platformLesson());
    vi.setSystemTime(new Date('2026-10-27T16:40:00.000Z'));
    const alone = (await t.call('GET', URL, 'guardianA')).json();
    expect([alone.state, alone.url]).toEqual(['ended', null]);
    const room = { id: L1, ends_at: '2026-10-27T16:30:00.000Z', room_ended_at: null };
    const inside = [{ role: 'teacher' as const, link: null }];
    t.join.roomLessons.mockResolvedValueOnce([{ ...room, status: 'confirmed', inside }]);
    const back = (await t.call('GET', URL, 'guardianA')).json();
    expect([back.state, String(back.url)]).toEqual(['open', expect.stringMatching(/\/join\/.+/)]);
    expect(t.join.roomLessons).toHaveBeenLastCalledWith([L1]);
  });

  it('a classroom link refused while open (room ended, rate limit): the Meet link, never 404', async () => {
    t.lessons.readSettings.mockResolvedValue({ ...SETTINGS, family_meetings_in_app: true });
    t.join.oneOfAny.mockResolvedValue(platformLesson());
    t.classroom.lessonsAhead.mockResolvedValueOnce([]);
    const res = await t.call('GET', URL, 'guardianA');
    expect([res.statusCode, res.json().state, res.json().url]).toEqual([200, 'open', MEET]);
  });
});
