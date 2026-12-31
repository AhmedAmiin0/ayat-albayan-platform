import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import type { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { MeetingArrivals } from '@/modules/teaching/classroom/live/meeting-live/meeting-arrivals';
import { MeetingLiveListener } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.listener';
import type { MeetingLivePush } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.push';
import { INVITEE, MEETING } from './meeting-live.fakes';

const NOW = new Date('2026-10-05T12:10:00.000Z');
const fakePush = () => ({
  staffEntered: vi.fn(async () => undefined),
  invited: vi.fn(async () => undefined),
});

function arrivals() {
  const order: string[] = [];
  const meetings = { closeIfEnded: vi.fn(async () => void order.push('close')) };
  const push = { staffEntered: vi.fn(async () => void order.push('tell')) };
  const service = new MeetingArrivals(
    meetings as unknown as InternalMeetingsService,
    push as unknown as MeetingLivePush,
  );
  return { service, meetings, push, order };
}
const entry = (role: string) => ({ meetingId: MEETING, identity: `${role}-0123456789ab` });

describe('MeetingArrivals: someone entered a meeting’s room', () => {
  it.each(['admin', 'teacher', 'assistant', 'sales'])(
    'a %s: an ended room is closed first, then the families are told',
    async (role) => {
      const { service, meetings, push, order } = arrivals();
      await service.joined(entry(role), NOW);
      expect(meetings.closeIfEnded).toHaveBeenCalledWith(MEETING, NOW);
      expect(push.staffEntered).toHaveBeenCalledWith(MEETING, NOW);
      expect(order).toEqual(['close', 'tell']);
    },
  );

  it.each(['guest', 'guardian', 'student', 'stranger'])(
    'a %s tells nobody; an ended room is still closed',
    async (role) => {
      const { service, meetings, push } = arrivals();
      await service.joined(entry(role), NOW);
      expect(meetings.closeIfEnded).toHaveBeenCalledTimes(1);
      expect(push.staffEntered).not.toHaveBeenCalled();
    },
  );

  it('never waits for the pushes: LiveKit is answered while they hang', async () => {
    const { service, push } = arrivals();
    push.staffEntered.mockReturnValue(new Promise(() => undefined));
    await expect(service.joined(entry('teacher'), NOW)).resolves.toBeUndefined();
    expect(push.staffEntered).toHaveBeenCalledOnce();
  });

  it('an identity that is none of ours tells nobody', async () => {
    const { service, push } = arrivals();
    for (const identity of ['', 'teacher', 'teacher-xyz', 'EG_0123456789ab'])
      await service.joined({ meetingId: MEETING, identity }, NOW);
    expect(push.staffEntered).not.toHaveBeenCalled();
  });
});

describe('MeetingLiveListener', () => {
  it('meeting_invite.created hands over the invitation', async () => {
    const listeners = new EventListeners();
    const push = fakePush();
    new MeetingLiveListener(listeners, push as unknown as MeetingLivePush).onModuleInit();
    await listeners.handlers()['meeting_invite.created']({
      id: '61000000-0000-4000-8000-000000000001',
      kind: 'meeting_invite.created',
      payload: { invitee_id: INVITEE, meeting_id: MEETING },
      occurred_at: NOW.toISOString(),
    });
    expect(push.invited).toHaveBeenCalledWith({ meetingId: MEETING, inviteeId: INVITEE });
  });
});
