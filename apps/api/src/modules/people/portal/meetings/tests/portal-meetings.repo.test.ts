import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PortalMeetingsRepo } from '@/modules/people/portal/meetings';

const IDS = { studentId: 's1', meetingId: 'm1' };
const filters = (f: ReturnType<typeof fakeDb>) =>
  f.calls.filter((c) => ['eq', 'neq'].includes(c.method)).map((c) => [c.method, ...c.args]);

describe('PortalMeetingsRepo.invited: the student on the meeting’s list, one round trip', () => {
  it('true for a live student invitee of that meeting, reading the id only', async () => {
    const f = fakeDb({ meeting_invitees: [{ data: [{ id: 'i1' }] }] });
    expect(await new PortalMeetingsRepo(f.db).invited(IDS)).toBe(true);
    expect(f.argsOf('meeting_invitees', 'select')).toEqual(['id']);
    expect(filters(f)).toEqual([
      ['eq', 'meeting_id', 'm1'],
      ['eq', 'kind', 'student'],
      ['eq', 'student_id', 's1'],
      ['neq', 'status', 'cancelled'],
    ]);
    expect(f.argsOf('meeting_invitees', 'limit')).toEqual([1]);
    expect(f.trips).toEqual(['meeting_invitees']);
  });

  it('false when the student is not (or no longer) invited', async () => {
    const f = fakeDb({ meeting_invitees: [{ data: [] }] });
    expect(await new PortalMeetingsRepo(f.db).invited(IDS)).toBe(false);
  });

  it('a failed read is a 500', async () => {
    const f = fakeDb({ meeting_invitees: [{ error: PG_ERRORS.other }] });
    expect((await answerOfRejection(new PortalMeetingsRepo(f.db).invited(IDS))).status).toBe(500);
  });
});
