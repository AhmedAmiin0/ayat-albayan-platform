import { ROOM_ENGINES_HEADER } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { decode } from '@/modules/teaching/classroom/classroom.fakes';
import { meetingRow } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { InternalMeetingJoinService } from '@/modules/teaching/classroom';
import { MEETING_ID, portalMeetingsApp, S1 } from './portal-meetings.fakes';

type App = Awaited<ReturnType<typeof portalMeetingsApp>>;
const JOIN = `/portal/students/${S1}/meetings/${MEETING_ID}/join`;
const PHONE = /\+\d{8,15}/;

describe('POST /portal/students/:id/meetings/:meetingId/join', () => {
  let t: App;
  beforeAll(async () => {
    t = await portalMeetingsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.meetings.byId.mockResolvedValue(meetingRow());
  });

  it('the guardian’s invited student: a guest in the meeting’s room, no phone', async () => {
    const res = await t.call(JOIN, 'guardianA');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ role: 'guest', room: `meeting-${MEETING_ID}` });
    expect(decode(res.json().token).name).toBe('سلمى');
    expect(res.body).not.toMatch(PHONE);
    expect(t.invites.invited).toHaveBeenCalledWith({ studentId: S1, meetingId: MEETING_ID });
  });

  it('passes what the family’s page can run (docs/82 §2)', async () => {
    const invitee = vi.spyOn(t.app.get(InternalMeetingJoinService), 'invitee');
    const authorization = 'Bearer guardianA';
    const headers = { authorization, [ROOM_ENGINES_HEADER]: 'agora' };
    await t.app.inject({ method: 'POST', url: JOIN, headers });
    await t.call(JOIN, 'guardianA');
    expect(invitee.mock.calls.map(([call]) => call.engines)).toEqual([['agora'], []]);
  });

  it('the student’s own login joins the same way', async () => {
    expect((await t.call(JOIN, 'student1')).statusCode).toBe(200);
  });

  it('a student the meeting did not invite: 404 meeting_not_found, nobody admitted', async () => {
    t.invites.invited.mockResolvedValueOnce(false);
    const res = await t.call(JOIN, 'guardianA');
    expect([res.statusCode, res.json().code]).toEqual([404, 'meeting_not_found']);
    expect(t.meetings.byId).not.toHaveBeenCalled();
  });

  it('an ended or cancelled meeting: 410 meeting_ended', async () => {
    t.meetings.byId.mockResolvedValueOnce(meetingRow({ ends_at: '2026-10-05T09:30:00.000Z' }));
    const ended = await t.call(JOIN, 'guardianA');
    expect([ended.statusCode, ended.json().code]).toEqual([410, 'meeting_ended']);
    t.meetings.byId.mockResolvedValueOnce(meetingRow({ cancelled_at: '2026-10-05T09:30:00.000Z' }));
    expect((await t.call(JOIN, 'guardianA')).statusCode).toBe(410);
  });

  it('staff are 403; signed out is 401; a malformed id is 400', async () => {
    expect((await t.call(JOIN, 'admin')).statusCode).toBe(403);
    expect((await t.call(JOIN)).statusCode).toBe(401);
    const bad = `/portal/students/${S1}/meetings/nope/join`;
    expect((await t.call(bad, 'guardianA')).statusCode).toBe(400);
    expect(t.invites.invited).not.toHaveBeenCalled();
  });
});
