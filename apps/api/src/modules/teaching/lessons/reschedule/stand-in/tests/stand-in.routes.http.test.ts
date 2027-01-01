import { HR_PART_OFF } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN,
  LESSON_ID,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { type Asking, standInApp } from './stand-in.test-app';

const LEAVE = 'e1000000-0000-4000-8000-000000000001';
const NOW = '2026-10-02T10:00:00.000Z';
const DAYS = { from: '2026-10-04T00:00:00+03:00', to: '2026-10-05T00:00:00+03:00' };
const query = new URLSearchParams(DAYS).toString();
const touched = (id: string, asked = query) => `/teachers/${id}/time-off/touched?${asked}`;
const KEEP = `/lessons/${LESSON_ID}/keep-in-leave`;

const ROUTES: readonly Asking[] = [
  { url: '/lessons/in-leave' },
  { url: `/lessons/in-leave/${LEAVE}` },
  { url: `/lessons/${LESSON_ID}/stand-ins` },
  { method: 'POST', url: KEEP, body: { time_off_id: LEAVE } },
  { url: touched(TEACHER_ID) },
];
const EMPTY = {
  leaves: { server_now: NOW, left: 0, leaves: [] },
  rows: { server_now: NOW, left: 0, next: null, rows: [] },
  teachers: { server_now: NOW, items: [] },
  keep: true,
  touched: { server_now: NOW, lessons: [], later: 0, stand_ins: 0 },
};

describe('the stand-in routes (docs/83 §5)', () => {
  let h: Awaited<ReturnType<typeof standInApp>>;
  beforeAll(async () => {
    h = await standInApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    h.part(true);
    h.answers.leaves.mockResolvedValue(EMPTY.leaves);
    h.answers.rows.mockResolvedValue(EMPTY.rows);
    h.answers.teachers.mockResolvedValue(EMPTY.teachers);
    h.answers.keep.mockResolvedValue(EMPTY.keep);
    h.answers.touched.mockResolvedValue(EMPTY.touched);
  });
  const status = async (asking: Asking) => (await h.call(asking)).statusCode;
  const asked = () => Object.values(h.answers).reduce((sum, fn) => sum + fn.mock.calls.length, 0);

  it.each(ROUTES)('the part off: $url is a 404 and nothing is asked', async (route) => {
    h.part(false);
    const res = await h.call(route);
    expect([res.statusCode, res.json().code]).toEqual([404, HR_PART_OFF]);
    expect(asked()).toBe(0);
  });

  it('the part off: a colleague reads the same 404 as everybody, not a 403', async () => {
    h.part(false);
    const res = await h.call({ url: touched(OTHER_TEACHER_ID), token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, HR_PART_OFF]);
  });

  it('the office reads each list from its own service', async () => {
    expect((await h.call({ url: '/lessons/in-leave' })).json()).toEqual(EMPTY.leaves);
    expect((await h.call({ url: `/lessons/in-leave/${LEAVE}` })).json()).toEqual(EMPTY.rows);
    expect(h.answers.rows).toHaveBeenCalledWith(LEAVE);
    const people = await h.call({ url: `/lessons/${LESSON_ID}/stand-ins` });
    expect(people.json()).toEqual(EMPTY.teachers);
    expect(h.answers.teachers).toHaveBeenCalledWith(LESSON_ID);
  });

  it('keeps a lesson for whoever is signed in, and answers whether its teacher is told', async () => {
    const res = await h.call({ method: 'POST', url: KEEP, body: { time_off_id: LEAVE } });
    expect([res.statusCode, res.json()]).toEqual([200, {}]);
    const input = { lessonId: LESSON_ID, timeOffId: LEAVE, actorId: ADMIN.id };
    expect(h.answers.keep).toHaveBeenCalledWith(input);
    expect(await status({ method: 'POST', url: KEEP, body: {} })).toBe(400);
    const keepAt = async (expected_starts_at: string) => {
      const seen = { time_off_id: LEAVE, expected_starts_at };
      return (await h.call({ method: 'POST', url: KEEP, body: seen })).json();
    };
    expect(await keepAt('2126-10-04T14:00:00.000Z')).toEqual({ told: true });
    expect(await keepAt(NOW)).toEqual({ told: false });
    expect(h.answers.keep).toHaveBeenLastCalledWith({ ...input, expectedStartsAt: NOW });
  });

  it.each(ROUTES.slice(0, 4))('a teacher or a family never reaches $url', async (route) => {
    expect(await status({ ...route, token: 'teacher' })).toBe(403);
    expect(await status({ ...route, token: 'guardian' })).toBe(403);
    expect(asked()).toBe(0);
  });

  it('a teacher reads what their own days off touch, and nobody else’s', async () => {
    expect(await status({ url: touched(TEACHER_ID), token: 'teacher' })).toBe(200);
    expect(h.answers.touched).toHaveBeenCalledWith(TEACHER_ID, DAYS);
    expect(await status({ url: touched(OTHER_TEACHER_ID), token: 'teacher' })).toBe(403);
    expect(await status({ url: touched(TEACHER_ID), token: 'unlinked' })).toBe(403);
    expect(await status({ url: touched(TEACHER_ID), token: 'guardian' })).toBe(403);
    expect(h.answers.touched).toHaveBeenCalledTimes(1);
  });

  it.each(['', 'from=x&to=y', new URLSearchParams({ from: DAYS.to, to: DAYS.from }).toString()])(
    'days that are missing, unreadable or upside down are a 400: «%s»',
    async (bad) => {
      expect(await status({ url: touched(TEACHER_ID, bad) })).toBe(400);
      expect(h.answers.touched).not.toHaveBeenCalled();
    },
  );
});
