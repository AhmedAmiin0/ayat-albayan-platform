import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { ChannelCardsRepo } from './channel-cards.repo';
import { ChannelCards } from './channel-cards.service';

/**
 * meeting_invite.created (migration 20261218000260) → a meeting_invite card in the invited
 * student's chat (docs/72 Part 7 item 8): ids and the time only, never a phone; it opens the
 * meeting in the family app. Staff invitees are told by bell and push at invite time.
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
    });
  }

  private async post(inviteeId: string): Promise<void> {
    const invitee = await this.repo.studentInvitee(inviteeId);
    if (!invitee) return;
    const starts_at = invitee.starts_at ? new Date(invitee.starts_at).toISOString() : null;
    const card = { type: 'meeting_invite' as const, meeting_id: invitee.meeting_id, starts_at };
    const body = ar.chatCards.meetingInvite;
    await this.cards.postToStudentsOnce({ studentIds: [invitee.student_id], card, body });
  }
}
