import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { describe, expect, it, vi } from 'vitest';
import type { PushTarget } from '@/common/push/push.service';
import {
  aMeeting,
  CHILD_LOGIN,
  fakeMeetingLive,
  GUARDIAN_LOGIN,
  INVITEE,
  MEETING,
  STUDENT,
} from './meeting-live.fakes';

const at = (time: string) => new Date(`2026-10-05T${time}:00.000Z`);
const DURING = at('12:10');
const told = (send: { mock: { calls: [PushTarget][] } }) =>
  send.mock.calls.map(([t]) => [t.subject, ...t.profileIds]);
const SCHEDULED = `${MEETING}:2026-10-05T12:00:00.000Z`;

describe('MeetingLivePush.staffEntered', () => {
  it('tells the guardian’s login and the student’s own, with the ids the tap needs', async () => {
    const { push, send } = fakeMeetingLive(aMeeting());
    await push.staffEntered(MEETING, DURING);
    expect(told(send)).toEqual([
      [SCHEDULED, GUARDIAN_LOGIN],
      [SCHEDULED, CHILD_LOGIN],
    ]);
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      kind: 'meeting_live',
      data: { meetingId: MEETING, studentId: STUDENT },
    });
  });

  it('an instant meeting has one subject; a moved one a new subject, so it tells again', async () => {
    const instant = fakeMeetingLive(aMeeting({ starts_at: null, planned_end_at: null }));
    await instant.push.staffEntered(MEETING, DURING);
    expect(told(instant.send)[0]).toEqual([`${MEETING}:instant`, GUARDIAN_LOGIN]);
    const moved = fakeMeetingLive(
      aMeeting({ starts_at: '2026-10-05T12:05:00+00:00', planned_end_at: '2026-10-05T13:00:00Z' }),
    );
    await moved.push.staffEntered(MEETING, DURING);
    expect(told(moved.send)[0]?.[0]).toBe(`${MEETING}:2026-10-05T12:05:00.000Z`);
  });

  it.each([
    ['ended', { ends_at: '2026-10-05T12:05:00.000Z' }],
    ['cancelled', { cancelled_at: '2026-10-05T12:05:00.000Z' }],
    ['revoked', { revoked: true }],
  ])('nobody is told of a meeting that was %s', async (_name, over) => {
    const { push, send } = fakeMeetingLive(aMeeting(over));
    await push.staffEntered(MEETING, DURING);
    expect(send).not.toHaveBeenCalled();
  });

  it('nor of one whose room a family could not enter, or one gone', async () => {
    const late = fakeMeetingLive(aMeeting());
    await late.push.staffEntered(MEETING, at('15:01'));
    expect(late.send).not.toHaveBeenCalled();
    const gone = fakeMeetingLive(null);
    await gone.push.staffEntered(MEETING, DURING);
    expect(gone.send).not.toHaveBeenCalled();
  });

  it('never throws: a failed read is logged, the webhook answers', async () => {
    const { push, repo } = fakeMeetingLive(aMeeting());
    repo.meeting.mockRejectedValue(new Error('down'));
    await expect(push.staffEntered(MEETING, DURING)).resolves.toBeUndefined();
  });
});

describe('MeetingLivePush.invited: a family invited while the meeting runs', () => {
  const ref = { meetingId: MEETING, inviteeId: INVITEE };

  it('an instant meeting, or a scheduled one that started: only that family is told', async () => {
    const instant = fakeMeetingLive(aMeeting({ starts_at: null, planned_end_at: null }));
    await instant.push.invited(ref, DURING);
    expect(instant.repo.meeting).toHaveBeenCalledWith(MEETING, INVITEE);
    expect(told(instant.send)).toHaveLength(2);
    const started = fakeMeetingLive(aMeeting());
    await started.push.invited(ref, at('12:00'));
    expect(told(started.send)[0]).toEqual([SCHEDULED, GUARDIAN_LOGIN]);
  });

  it('not before its start, though the room is open; not once it cannot be joined', async () => {
    for (const now of [at('11:50'), at('08:00'), at('15:01')]) {
      const { push, send } = fakeMeetingLive(aMeeting());
      await push.invited(ref, now);
      expect(send).not.toHaveBeenCalled();
    }
  });

  it('a failed read is thrown: the outbox tries again', async () => {
    const { push, repo } = fakeMeetingLive(aMeeting());
    repo.meeting.mockRejectedValue(new Error('down'));
    await expect(push.invited(ref, DURING)).rejects.toThrow('down');
  });

  it('reads the join window the join uses', async () => {
    const { push, repo } = fakeMeetingLive(aMeeting());
    repo.joinWindow = vi.fn(async () => ({ ...DEFAULT_JOIN_WINDOW, closesAfterMin: 0 }));
    await push.invited(ref, DURING);
    expect(repo.joinWindow).toHaveBeenCalled();
  });
});
