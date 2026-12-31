import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { MeetingLiveRepo } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.repo';
import { aMeeting, INVITEE, MEETING } from './meeting-live.fakes';

const meetings = { joinWindow: async () => DEFAULT_JOIN_WINDOW } as unknown as InternalMeetingsRepo;
const { students, ...row } = aMeeting();
const invitees = [{ student: students[0] }, { student: null }];

describe('MeetingLiveRepo', () => {
  it('the meeting with its live student invitees and their logins, one read', async () => {
    const f = fakeDb({ meetings: [{ data: { ...row, invitees } }] });
    expect(await new MeetingLiveRepo(f.db, meetings).meeting(MEETING)).toEqual(aMeeting());
    const filters = f.calls.filter((c) => ['eq', 'neq'].includes(c.method));
    expect(filters.map((c) => [c.method, ...c.args])).toEqual([
      ['eq', 'id', MEETING],
      ['eq', 'invitees.kind', 'student'],
      ['neq', 'invitees.status', 'cancelled'],
    ]);
    expect(f.trips).toEqual(['meetings']);
  });

  it('one invitee only, for a late invitation; null for a meeting gone', async () => {
    const f = fakeDb({ meetings: [{ data: { ...row, invitees } }, { data: null }] });
    const repo = new MeetingLiveRepo(f.db, meetings);
    await repo.meeting(MEETING, INVITEE);
    expect(f.calls.map((c) => c.args)).toContainEqual(['invitees.id', INVITEE]);
    expect(await repo.meeting(MEETING)).toBeNull();
  });
});
