import { Inject, Injectable, Logger } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { ChannelCards } from '@/modules/teaching/student-channels';
import type { ResolvedInvitee } from './meeting-invitee.resolver';

/**
 * A student invitee also finds the invitation in their chat (docs/72 Part 7 item 8): a
 * meeting_invite card with ids and the time only, that opens the meeting in the family app. Staff
 * are told by bell and push (MeetingInviteSender). Never fails the invitation.
 */
@Injectable()
export class MeetingInviteCards {
  private readonly log = new Logger(MeetingInviteCards.name);

  constructor(@Inject(ChannelCards) private readonly cards: ChannelCards) {}

  async tell(
    meeting: { id: string; starts_at: string | null },
    invitees: readonly ResolvedInvitee[],
  ): Promise<void> {
    const studentIds = invitees.flatMap((i) =>
      i.kind === 'student' && i.studentId ? [i.studentId] : [],
    );
    if (studentIds.length === 0) return;
    const starts_at = meeting.starts_at ? new Date(meeting.starts_at).toISOString() : null;
    const card = { type: 'meeting_invite' as const, meeting_id: meeting.id, starts_at };
    await this.cards
      .postToStudents({ studentIds, card, body: ar.chatCards.meetingInvite })
      .catch((e: unknown) => this.log.warn(`meeting_invite card ${meeting.id}: ${String(e)}`));
  }
}
