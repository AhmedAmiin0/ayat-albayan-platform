import { describe, expect, it } from 'vitest';
import { portalMeetingRoutes } from '../portal-meeting.routes';

const S = '11111111-1111-4111-8111-111111111111';
const M = '33333333-3333-4333-8333-333333333333';
const joined = { url: 'wss://lk.example.org', token: 'jwt', room: `meeting-${M}`, role: 'guest' };

describe('portalMeetingRoutes.running', () => {
  const { running } = portalMeetingRoutes;
  const now = '2026-10-05T12:30:00.000Z';
  const meeting = {
    ...{ id: M, title: 'اجتماع', starts_at: null, planned_end_at: null },
    ...{ opens_at: now, closes_at: now },
  };

  const none = { running: null, next_opens_at: null };

  it('GET under the login’s own student, family scope key, portal tag', () => {
    expect(`${running.method} ${running.path}`).toBe('GET /portal/students/:id/meetings/running');
    expect([running.permissions, running.tags]).toEqual([['self.portal'], ['portal']]);
    expect(running.params.safeParse({ id: 'x' }).success).toBe(false);
  });

  it('answers a meeting or null, and an installed app accepts a field it does not know', () => {
    const { response } = running;
    expect(response.parse({ ...none, server_now: now }).running).toBeNull();
    const answer = { running: meeting, next_opens_at: now, server_now: now };
    const grown = { ...answer, running: { ...meeting, room: 'new' }, later: 1 };
    expect(response.parse(grown)).toEqual(answer);
    const wrong = { ...answer, running: { ...meeting, id: 'x' } };
    expect(response.safeParse(wrong).success).toBe(false);
  });
});

describe('portalMeetingRoutes.join (docs/72 Part 7 item 8: a meeting the student was invited to)', () => {
  it('POST under the login’s own student, family scope key, portal tag', () => {
    const r = portalMeetingRoutes.join;
    expect(`${r.method} ${r.path}`).toBe('POST /portal/students/:id/meetings/:meetingId/join');
    expect([r.permissions, r.tags]).toEqual([['self.portal'], ['portal']]);
  });

  it('refuses ids that are not uuids', () => {
    const { params } = portalMeetingRoutes.join;
    expect(params.safeParse({ id: S, meetingId: 'x' }).success).toBe(false);
    expect(params.safeParse({ id: 'x', meetingId: M }).success).toBe(false);
    expect(params.parse({ id: S, meetingId: M })).toEqual({ id: S, meetingId: M });
  });

  it('answers the room join the staff and guest joins answer', () => {
    const { response } = portalMeetingRoutes.join;
    expect(response.parse(joined)).toEqual(joined);
    expect(response.safeParse({ ...joined, role: 'owner' }).success).toBe(false);
  });
});
