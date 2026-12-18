import { describe, expect, it } from 'vitest';
import { channelLessonRoutes as routes } from '../channel-lesson.routes';

const ID = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T09:00:00.000Z';
const WINDOW = {
  lesson_id: ID,
  starts_at: '2026-12-18T10:00:00.000Z',
  ends_at: '2026-12-18T10:30:00.000Z',
  opens_at: '2026-12-18T09:45:00.000Z',
  closes_at: '2026-12-18T10:30:00.000Z',
  state: 'early',
};
const RUNNING = {
  lesson_id: ID,
  started_at: '2026-12-18T10:01:00.000Z',
  ends_at: '2026-12-18T10:30:00.000Z',
  inside: false,
};

describe('channelLessonRoutes', () => {
  it('serves the window and the running lesson per audience, and the teacher list', () => {
    const lines = Object.values(routes).map((r) => `${r.method} ${r.path}`);
    expect(lines).toEqual([
      'GET /teachers/me/channels/:id/lesson-window',
      'GET /portal/students/:id/channel/lesson-window',
      'GET /teachers/me/channels/:id/running-lesson',
      'GET /portal/students/:id/channel/running-lesson',
      'GET /teachers/me/running-lessons',
    ]);
  });

  it('takes the student id and refuses anything else', () => {
    expect(routes.teacherWindow.params.parse({ id: ID })).toEqual({ id: ID });
    expect(routes.portalRunning.params.safeParse({ id: 'x' }).success).toBe(false);
  });

  it('answers the next window or none, always with the server clock', () => {
    const body = { next: WINDOW, server_now: NOW };
    expect(routes.portalWindow.response.parse(body)).toEqual(body);
    expect(routes.teacherWindow.response.parse({ next: null, server_now: NOW }).next).toBeNull();
    expect(routes.teacherWindow.response.safeParse({ next: null }).success).toBe(false);
    const bad = { next: { ...WINDOW, state: 'later' }, server_now: NOW };
    expect(routes.teacherWindow.response.safeParse(bad).success).toBe(false);
  });

  it('answers the running lesson or none; the list names the student, never a phone', () => {
    expect(routes.teacherRunning.response.parse({ running: RUNNING, server_now: NOW })).toEqual({
      running: RUNNING,
      server_now: NOW,
    });
    const item = { ...RUNNING, student_id: ID };
    expect(routes.teacherRunningAll.response.parse({ items: [item], server_now: NOW })).toEqual({
      items: [item],
      server_now: NOW,
    });
    const leak = { items: [{ ...item, phone: '+966500000000' }], server_now: NOW };
    expect(routes.teacherRunningAll.response.safeParse(leak).success).toBe(false);
  });

  it('can_join is only ever false, and absent leaves the way in', () => {
    const refused = { running: { ...RUNNING, can_join: false }, server_now: NOW };
    expect(routes.portalRunning.response.parse(refused).running?.can_join).toBe(false);
    const yes = { running: { ...RUNNING, can_join: true }, server_now: NOW };
    expect(routes.portalRunning.response.safeParse(yes).success).toBe(false);
    const list = { items: [{ ...RUNNING, student_id: ID, can_join: false }], server_now: NOW };
    expect(routes.teacherRunningAll.response.parse(list)).toEqual(list);
  });

  it('lets each audience in by its own permission under the student-channels tag', () => {
    const access = Object.values(routes).map((r) => r.permissions.join());
    expect(access).toEqual([
      'self.teacher',
      'self.portal',
      'self.teacher',
      'self.portal',
      'self.teacher',
    ]);
    expect(new Set(Object.values(routes).flatMap((r) => r.tags))).toEqual(
      new Set(['student-channels']),
    );
  });
});
