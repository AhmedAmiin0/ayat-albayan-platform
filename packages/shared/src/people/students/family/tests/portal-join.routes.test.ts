import { describe, expect, it } from 'vitest';
import { portalJoinRoutes } from '../portal-join.routes';

const L = '22222222-2222-4222-8222-222222222222';
const S = '11111111-1111-4111-8111-111111111111';
const target = {
  lesson_id: L,
  student_id: S,
  tz: 'Africa/Cairo',
  starts_at: '2026-12-17T16:00:00.000Z',
  ends_at: '2026-12-17T16:30:00.000Z',
  opens_at: '2026-12-17T15:45:00.000Z',
  state: 'open',
  url: 'https://meet.google.com/abc-defg-hij',
  server_now: '2026-12-17T15:50:00.000Z',
};

describe('portalJoinRoutes.target (docs/71 Part 3: the lesson from a join link)', () => {
  it('GET by lesson only, family scope key, portal tag', () => {
    const r = portalJoinRoutes.target;
    expect(`${r.method} ${r.path}`).toBe('GET /portal/lessons/:lessonId/join-target');
    expect([r.permissions, r.tags]).toEqual([['self.portal'], ['portal']]);
  });

  it('refuses a lesson id that is not a uuid', () => {
    const { params } = portalJoinRoutes.target;
    expect(params.safeParse({ lessonId: 'x' }).success).toBe(false);
    expect(params.parse({ lessonId: L })).toEqual({ lessonId: L });
  });

  it('answers the window state, the server time and a url only from the closed list', () => {
    const { response } = portalJoinRoutes.target;
    expect(response.parse(target)).toEqual(target);
    expect(response.parse({ ...target, state: 'early', url: null }).url).toBeNull();
    expect(response.safeParse({ ...target, state: 'late' }).success).toBe(false);
    expect(response.safeParse({ ...target, server_now: 'now' }).success).toBe(false);
    expect(response.safeParse({ ...target, tz: 'Mars/Base' }).success).toBe(false);
  });
});
