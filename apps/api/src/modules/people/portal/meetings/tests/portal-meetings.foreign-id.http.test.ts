import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MEETING_ID, portalMeetingsApp, S1, S3 } from './portal-meetings.fakes';

type App = Awaited<ReturnType<typeof portalMeetingsApp>>;
const joinOf = (studentId: string) => `/portal/students/${studentId}/meetings/${MEETING_ID}/join`;

describe('the family’s meeting join with another family’s student', () => {
  let t: App;
  beforeAll(async () => {
    t = await portalMeetingsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('another family’s child: 404 student_not_found; no invitation read, no room', async () => {
    const res = await t.call(joinOf(S3), 'guardianA');
    expect([res.statusCode, res.json().code]).toEqual([404, 'student_not_found']);
    expect(t.invites.invited).not.toHaveBeenCalled();
    expect(t.meetings.byId).not.toHaveBeenCalled();
  });

  it('another family’s running meeting: 404 student_not_found, no meeting read', async () => {
    for (const who of ['guardianA', 'student1'] as const) {
      const res = await t.read(`/portal/students/${S3}/meetings/running`, who);
      expect([res.statusCode, res.json().code]).toEqual([404, 'student_not_found']);
    }
    expect(t.invites.open).not.toHaveBeenCalled();
  });

  it('a student login with its sibling’s or a stranger’s id: the same 404', async () => {
    expect((await t.call(joinOf(S3), 'student1')).statusCode).toBe(404);
    expect((await t.call(joinOf(S1), 'guardianB')).statusCode).toBe(404);
    expect(t.invites.invited).not.toHaveBeenCalled();
  });
});
