import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { ChannelCardsRepo } from './channel-cards.repo';
import { ChannelCards } from './channel-cards.service';

const cardOf = (meeting_id: string, startsAt: string | null) => ({
  type: 'meeting_invite' as const,
  meeting_id,
  starts_at: startsAt && new Date(startsAt).toISOString(),
});

/**
 * meeting_invite.created (migration 20261218000260) → a meeting_invite card in the invited
 * student's chat (docs/72 Part 7 item 8): ids and the time only, never a phone; it opens the
 * meeting in the family app. meeting.changed (migration 20261229000640) → those cards saved again
 * with its start now: an open chat hears the write and reads its running meeting again. Staff
 * invitees are told by bell and push at invite time.
 */
@Injectable()
export class MeetingInviteListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(ChannelCards) private readonly cards: ChannelCards,
    @Inject(ChannelCardsRepo) private readonly repo: ChannelCardsRepo,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'meeting_invite.created': (e) => this.post(e.payload.invitee_id),
      'meeting.changed': (e) => this.resave(e.payload.meeting_id),
    });
  }

  private async post(inviteeId: string): Promise<void> {
    const invitee = await this.repo.studentInvitee(inviteeId);
    if (!invitee) return;
    const card = cardOf(invitee.meeting_id, invitee.starts_at);
    const body = ar.chatCards.meetingInvite;
    await this.cards.postToStudentsOnce({ studentIds: [invitee.student_id], card, body });
  }

  private async resave(meetingId: string): Promise<void> {
    const meeting = await this.repo.invitedStudents(meetingId);
    if (!meeting) return;
    const card = cardOf(meetingId, meeting.starts_at);
    await this.cards.resaveInvite({ studentIds: meeting.studentIds, card });
  }
}
