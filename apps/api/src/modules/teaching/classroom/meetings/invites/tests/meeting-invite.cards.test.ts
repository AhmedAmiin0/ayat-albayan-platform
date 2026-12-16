import { describe, expect, it, vi } from 'vitest';
import type { ChannelCards } from '@/modules/teaching/student-channels/cards';
import { MeetingInviteCards } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.cards';
import type { ResolvedInvitee } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.resolver';

const MEETING = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const S1 = '52000000-0000-4000-8000-000000000001';
const invitee = (over: Partial<ResolvedInvitee>): ResolvedInvitee => ({
  kind: 'student', profileId: null, studentId: S1, phone: '+201000000001', displayName: 'سهيلة', tz: 'UTC', ...over,
});
const boot = () => {
  const cards = { postToStudents: vi.fn(async () => 1) };
  return { cards, tell: new MeetingInviteCards(cards as unknown as ChannelCards) };
};

describe('MeetingInviteCards', () => {
  it('a student invitee gets a meeting_invite card in their chat, never a phone in it', async () => {
    const { cards, tell } = boot();
    const staff = invitee({ kind: 'staff', profileId: 'p1', studentId: null, phone: null });
    await tell.tell({ id: MEETING, starts_at: '2026-12-20T10:00:00+00:00' }, [staff, invitee({})]);
    expect(cards.postToStudents).toHaveBeenCalledWith({
      studentIds: [S1],
      card: { type: 'meeting_invite', meeting_id: MEETING, starts_at: '2026-12-20T10:00:00.000Z' },
      body: 'دعوة إلى اجتماع',
    });
    expect(JSON.stringify(cards.postToStudents.mock.calls)).not.toContain('+2010');
  });

  it('an instant meeting has no time; no student invitee posts nothing', async () => {
    const { cards, tell } = boot();
    await tell.tell({ id: MEETING, starts_at: null }, [invitee({})]);
    expect(cards.postToStudents).toHaveBeenCalledWith(expect.objectContaining({ card: { type: 'meeting_invite', meeting_id: MEETING, starts_at: null } }));
    cards.postToStudents.mockClear();
    await tell.tell({ id: MEETING, starts_at: null }, [invitee({ kind: 'phone', studentId: null })]);
    expect(cards.postToStudents).not.toHaveBeenCalled();
  });

  it('a failed card never fails the invitation', async () => {
    const { cards, tell } = boot();
    cards.postToStudents.mockRejectedValueOnce(new Error('down'));
    const told = tell.tell({ id: MEETING, starts_at: null }, [invitee({})]);
    await expect(told).resolves.toBeUndefined();
  });
});
