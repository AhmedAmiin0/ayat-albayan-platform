import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { aLesson, LESSON_ID, NOW, person, RING_ID, STUDENT_ID } from './lesson-call.builder';
import { dayRing } from './lesson-call.fakes';
import { doubles, lessonCallApp } from './lesson-call.test-app';

const staff = `/lessons/${LESSON_ID}/ring`;
const family = `/portal/students/${STUDENT_ID}/lessons/${LESSON_ID}/ring`;
const OTHER_STUDENT = '00000000-0000-4000-8000-0000000000c9';

describe('the ring routes over HTTP (docs/79 §5)', () => {
  let h: Awaited<ReturnType<typeof lessonCallApp>>;
  beforeAll(async () => {
    h = await lessonCallApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    const fresh = doubles();
    Object.assign(h.repo, fresh.repo);
    Object.assign(h.push, fresh.push);
  });

  const ringStaff = (token = 'teacher') =>
    h.call({ method: 'POST', url: staff, token, body: { studentId: STUDENT_ID } });
  const ringFamily = () => h.call({ method: 'POST', url: family, token: 'guardian' });

  it('the state answers server_now and the button, for staff and the family', async () => {
    const res = await h.call({
      method: 'GET',
      url: `${staff}?student=${STUDENT_ID}`,
      token: 'teacher',
    });
    expect([res.statusCode, res.json()]).toEqual([
      200,
      {
        server_now: NOW.toISOString(),
        can_ring: true,
        refusal: null,
        rings_left: 2,
        daily_max: 2,
        ring_seconds: 30,
        last: null,
      },
    ]);
    const mine = await h.call({ method: 'GET', url: family, token: 'guardian' });
    expect(mine.json()).toMatchObject({ server_now: NOW.toISOString(), can_ring: true });
  });

  it('a press answers the ring, its end and what is left', async () => {
    const res = await ringStaff();
    expect([res.statusCode, res.json()]).toEqual([
      200,
      {
        ring_id: RING_ID,
        rings_left: 1,
        ends_at: '2026-10-05T16:10:30.000Z',
      },
    ]);
    expect((await ringFamily()).statusCode).toBe(200);
  });

  it('each refusal is its own typed code, on both routes', async () => {
    h.repo.lesson.mockResolvedValue(aLesson().ended().build());
    for (const res of [await ringStaff(), await ringFamily()])
      expect([res.statusCode, res.json().code]).toEqual([403, 'call_window_closed']);
    h.repo.lesson.mockResolvedValue(aLesson().build());
    h.repo.inside.mockResolvedValue([person({ role: 'teacher' })]);
    expect((await ringFamily()).json().code).toBe('already_in_room');
    h.repo.inside.mockResolvedValue([]);
    h.repo.today.mockResolvedValue([dayRing(), dayRing()]);
    for (const res of [await ringStaff(), await ringFamily()])
      expect([res.statusCode, res.json().code]).toEqual([409, 'daily_limit']);
    expect(h.repo.insert).not.toHaveBeenCalled();
  });

  it('switched off: 403 call_disabled, and the state says so', async () => {
    const off = await lessonCallApp({ lesson_call_enabled: false });
    const res = await off.call({
      method: 'POST',
      url: staff,
      token: 'teacher',
      body: { studentId: STUDENT_ID },
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'call_disabled']);
    const state = await off.call({ method: 'GET', url: family, token: 'guardian' });
    expect(state.json()).toMatchObject({ can_ring: false, refusal: 'call_disabled' });
    await off.app.close();
  });

  it('a lesson the login may not ring is 404, with nothing written', async () => {
    expect((await ringStaff('stranger')).statusCode).toBe(404);
    const other = await h.call({
      method: 'POST',
      url: staff,
      token: 'teacher',
      body: { studentId: OTHER_STUDENT },
    });
    expect(other.statusCode).toBe(404);
    const foreign = `/portal/students/${OTHER_STUDENT}/lessons/${LESSON_ID}/ring`;
    expect((await h.call({ method: 'POST', url: foreign, token: 'guardian' })).statusCode).toBe(
      404,
    );
    expect(h.repo.insert).not.toHaveBeenCalled();
  });

  it('the state of a foreign lesson or student is the same 404, reading no ring', async () => {
    const strangerState = `${staff}?student=${STUDENT_ID}`;
    expect(
      (await h.call({ method: 'GET', url: strangerState, token: 'stranger' })).statusCode,
    ).toBe(404);
    const foreign = `/portal/students/${OTHER_STUDENT}/lessons/${LESSON_ID}/ring`;
    expect((await h.call({ method: 'GET', url: foreign, token: 'guardian' })).statusCode).toBe(404);
    expect(h.repo.today).not.toHaveBeenCalled();
  });

  it('the wrong side of the app is refused by permission; no login is 401', async () => {
    expect((await h.call({ method: 'POST', url: family, token: 'teacher' })).statusCode).toBe(403);
    expect((await ringStaff('guardian')).statusCode).toBe(403);
    expect((await h.call({ method: 'POST', url: family })).statusCode).toBe(401);
  });

  it('a bad body or id is 400', async () => {
    const res = await h.call({
      method: 'POST',
      url: staff,
      token: 'teacher',
      body: { studentId: 'x' },
    });
    expect(res.statusCode).toBe(400);
    const bad = await h.call({ method: 'GET', url: '/lessons/not-a-uuid/ring', token: 'teacher' });
    expect(bad.statusCode).toBe(400);
  });
});
