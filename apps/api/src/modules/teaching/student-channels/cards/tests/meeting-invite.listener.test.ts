import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import type { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';
import type { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';
import { MeetingInviteListener } from '@/modules/teaching/student-channels/cards/meeting-invite.listener';

const MEETING = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const INVITEE = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const S1 = '52000000-0000-4000-8000-000000000001';
const event = {
  id: '61000000-0000-4000-8000-000000000001',
  kind: 'meeting_invite.created' as const,
  payload: { invitee_id: INVITEE, meeting_id: MEETING },
  occurred_at: '2026-12-18T10:00:00.000Z',
};
type Invitee = Awaited<ReturnType<ChannelCardsRepo['studentInvitee']>>;

const changed = {
  ...{ id: event.id, kind: 'meeting.changed' as const, occurred_at: event.occurred_at },
  payload: { meeting_id: MEETING },
};
type Meeting = Awaited<ReturnType<ChannelCardsRepo['invitedStudents']>>;

function boot(invitee: Invitee, meeting: Meeting = null) {
  const listeners = new EventListeners();
  const cards = {
    postToStudentsOnce: vi.fn(async () => 1),
    resaveInvite: vi.fn(async () => undefined),
  };
  const repo = {
    studentInvitee: vi.fn(async () => invitee),
    invitedStudents: vi.fn(async () => meeting),
  };
  const listener = new MeetingInviteListener(
    listeners,
    cards as unknown as ChannelCards,
    repo as unknown as ChannelCardsRepo,
  );
  listener.onModuleInit();
  return {
    handle: listeners.handlers()['meeting_invite.created'],
    onChanged: listeners.handlers()['meeting.changed'],
    ...{ cards, repo },
  };
}

describe('MeetingInviteListener (docs/72 Part 7 item 8)', () => {
  it('a student invitee gets a meeting_invite card in their chat: ids and the time only', async () => {
    const { handle, cards, repo } = boot({ student_id: S1, meeting_id: MEETING, starts_at: '2026-12-20T10:00:00+00:00' });
    await handle(event);
    expect(repo.studentInvitee).toHaveBeenCalledWith(INVITEE);
    expect(cards.postToStudentsOnce).toHaveBeenCalledWith({
      studentIds: [S1],
      card: { type: 'meeting_invite', meeting_id: MEETING, starts_at: '2026-12-20T10:00:00.000Z' },
      body: 'دعوة إلى اجتماع',
    });
  });

  it('an instant meeting has no time', async () => {
    const { handle, cards } = boot({ student_id: S1, meeting_id: MEETING, starts_at: null });
    await handle(event);
    const card = { type: 'meeting_invite', meeting_id: MEETING, starts_at: null };
    expect(cards.postToStudentsOnce).toHaveBeenCalledWith(expect.objectContaining({ card }));
  });

  it('nothing for an invitee gone or without a student', async () => {
    const gone = boot(null);
    await gone.handle(event);
    expect(gone.cards.postToStudentsOnce).not.toHaveBeenCalled();
  });
});

describe('MeetingInviteListener: a meeting that ended, was cancelled or moved (docs/81 §3)', () => {
  const moved = { starts_at: '2026-12-21T09:00:00+00:00', studentIds: [S1] };

  it('saves the invited students’ cards again with the current start', async () => {
    const { onChanged, cards, repo } = boot(null, moved);
    await onChanged(changed);
    expect(repo.invitedStudents).toHaveBeenCalledWith(MEETING);
    expect(cards.resaveInvite).toHaveBeenCalledWith({
      studentIds: [S1],
      card: { type: 'meeting_invite', meeting_id: MEETING, starts_at: '2026-12-21T09:00:00.000Z' },
    });
    expect(cards.postToStudentsOnce).not.toHaveBeenCalled();
  });

  it('delivered twice, it saves the same values', async () => {
    const { onChanged, cards } = boot(null, moved);
    await onChanged(changed);
    await onChanged(changed);
    const [first, second] = cards.resaveInvite.mock.calls;
    expect(second).toEqual(first);
  });

  it('nothing for a meeting gone', async () => {
    const { onChanged, cards } = boot(null);
    await onChanged(changed);
    expect(cards.resaveInvite).not.toHaveBeenCalled();
  });
});
