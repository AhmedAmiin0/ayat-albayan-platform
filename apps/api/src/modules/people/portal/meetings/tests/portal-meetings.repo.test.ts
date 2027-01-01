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

describe('PortalMeetingsRepo.open: the student’s meetings that may be joined, one bounded read', () => {
  const input = {
    ...{ studentId: 's1', instantSince: '2026-10-05T10:00:00.000Z' },
    ...{ endsAfter: '2026-10-05T10:30:00.000Z', startsBefore: '2026-10-07T00:00:00.000Z' },
  };

  it('live student invitations with the meeting’s own columns, bounded in time and number', async () => {
    const row = { id: 'm1', title: 'اجتماع' };
    const f = fakeDb({ meeting_invitees: [{ data: [{ meeting: row }] }] });
    expect(await new PortalMeetingsRepo(f.db).open(input)).toEqual([row]);
    expect(f.argsOf('meeting_invitees', 'select')).toEqual([
      'meeting:meetings!inner(id, title, created_at, starts_at, planned_end_at, ends_at, cancelled_at, revoked)',
    ]);
    expect(filters(f)).toEqual([
      ['eq', 'kind', 'student'],
      ['eq', 'student_id', 's1'],
      ['neq', 'status', 'cancelled'],
      ['eq', 'meeting.revoked', false],
    ]);
    const isNull = f.calls.filter((c) => c.method === 'is').map((c) => c.args);
    expect(isNull).toEqual([
      ['meeting.ends_at', null],
      ['meeting.cancelled_at', null],
    ]);
    expect(f.argsOf('meeting_invitees', 'or')).toEqual([
      'and(starts_at.is.null,created_at.gte.2026-10-05T10:00:00.000Z),and(planned_end_at.gte.2026-10-05T10:30:00.000Z,starts_at.lt.2026-10-07T00:00:00.000Z)',
      { referencedTable: 'meeting' },
    ]);
    expect(f.argsOf('meeting_invitees', 'order')).toEqual(['created_at', { ascending: false }]);
    expect(f.argsOf('meeting_invitees', 'limit')).toEqual([50]);
    expect(f.trips).toEqual(['meeting_invitees']);
  });

  it('a failed read is a 500', async () => {
    const f = fakeDb({ meeting_invitees: [{ error: PG_ERRORS.other }] });
    expect((await answerOfRejection(new PortalMeetingsRepo(f.db).open(input))).status).toBe(500);
  });
});
