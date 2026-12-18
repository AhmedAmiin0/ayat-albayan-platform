import { describe, expect, it } from 'vitest';
import { teacherLessonRoutes as routes } from '..';

const LESSON = '00000000-0000-4000-8000-000000000001';

describe('teacherLessonRoutes (docs/46 C3, C4)', () => {
  it.each([
    ['lessons', 'GET /teachers/me/lessons'],
    ['cancel', 'POST /teachers/me/lessons/:id/cancel'],
    ['confirm', 'POST /teachers/me/lessons/:id/confirm-attendance'],
    ['reschedule', 'POST /teachers/me/lessons/:id/reschedule'],
    ['acceptRequest', 'POST /teachers/me/requests/:id/accept'],
    ['declineRequest', 'POST /teachers/me/requests/:id/decline'],
  ] as const)('%s keeps its path, let in by self.teacher, tagged teachers', (key, wire) => {
    const route = routes[key];
    expect(`${route.method} ${route.path}`).toBe(wire);
    expect([route.permissions, route.tags]).toEqual([['self.teacher'], ['teachers']]);
  });

  it('names the lesson by uuid', () => {
    expect(routes.cancel.params.parse({ id: LESSON })).toEqual({ id: LESSON });
    expect(routes.confirm.params.safeParse({ id: 'l1' }).success).toBe(false);
  });

  it('takes a cancel with a reason only, and refuses a blank one', () => {
    expect(routes.cancel.body.parse({ reason: 'سفر' })).toEqual({ reason: 'سفر' });
    expect(routes.cancel.body.safeParse({ reason: ' ' }).success).toBe(false);
    expect(routes.cancel.body.safeParse({}).success).toBe(false);
  });

  it('confirms with no body, or with the time a push asked about (docs/76 §5)', () => {
    expect(routes.confirm.body.parse(undefined)).toEqual({});
    const at = { expectedStartsAt: '2026-10-04T14:00:00+00:00' };
    expect(routes.confirm.body.parse(at)).toEqual(at);
    expect(routes.confirm.body.safeParse({ expectedStartsAt: '2026-10-04 14:00' }).success).toBe(false);
  });

  it('reads her lessons by a window whose end follows its start', () => {
    const week = { from: '2026-10-04T00:00:00Z', to: '2026-10-11T00:00:00Z' };
    expect(routes.lessons.query.parse(week)).toEqual(week);
    const back = { from: week.to, to: week.from };
    expect(routes.lessons.query.safeParse(back).success).toBe(false);
    expect(routes.lessons.query.safeParse({ from: week.from }).success).toBe(false);
  });

  it('answers her lessons as a list, and refuses a lesson that is no view', () => {
    expect(routes.lessons.response.parse([])).toEqual([]);
    expect(routes.lessons.response.safeParse([{ id: LESSON }]).success).toBe(false);
  });

  it('answers one lesson view, and refuses a list or a bare id', () => {
    expect(routes.cancel.response.safeParse([]).success).toBe(false);
    expect(routes.confirm.response.safeParse({ id: LESSON }).success).toBe(false);
  });

  it('answers a family request by its uuid: accept without a body, decline with an optional note', () => {
    expect('body' in routes.acceptRequest).toBe(false);
    expect(routes.declineRequest.body.parse(undefined)).toEqual({});
    expect(routes.declineRequest.body.parse({ note: 'لا وقت' })).toEqual({ note: 'لا وقت' });
    expect(routes.acceptRequest.params.safeParse({ id: 'p1' }).success).toBe(false);
  });

  it('moves her lesson with a new start only', () => {
    const startsAt = '2026-10-05T14:00:00Z';
    expect(routes.reschedule.body.parse({ startsAt })).toEqual({ startsAt });
    expect(routes.reschedule.body.safeParse({ startsAt, scope: 'rule' }).success).toBe(false);
  });
});
