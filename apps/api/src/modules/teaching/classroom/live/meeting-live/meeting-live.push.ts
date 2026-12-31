import { canJoinMeeting } from '@ab/schedule';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { familyTargets } from '@/common/push/family-readers';
import { PushService, type PushTarget } from '@/common/push/push.service';
import { MeetingLiveRepo } from './meeting-live.repo';
import type { InvitationRef, LiveMeeting } from './meeting-live.types';

/** One per family login and start: a second arrival is told to nobody, a moved meeting again. */
export function meetingLivePushes(meeting: LiveMeeting): PushTarget[] {
  const start = meeting.starts_at ? new Date(meeting.starts_at).toISOString() : 'instant';
  const event = {
    kind: 'meeting_live' as const,
    subject: `${meeting.id}:${start}`,
    data: { meetingId: meeting.id },
  };
  const at = meeting.starts_at ?? meeting.created_at;
  return familyTargets(event, { at, students: meeting.students });
}

const started = (meeting: LiveMeeting, now: Date): boolean =>
  !meeting.starts_at || Date.parse(meeting.starts_at) <= now.getTime();

/**
 * Tells the invited families that their meeting started (docs/81 §4), only while they could join
 * it, by the join's own rule: never one that ended, was cancelled or was revoked.
 */
@Injectable()
export class MeetingLivePush {
  private readonly log = new Logger(MeetingLivePush.name);

  constructor(
    @Inject(MeetingLiveRepo) private readonly repo: MeetingLiveRepo,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  /** From the LiveKit webhook, which must acknowledge: never throws. */
  async staffEntered(meetingId: string, now: Date): Promise<void> {
    try {
      const meeting = await this.joinable(await this.repo.meeting(meetingId), now);
      if (meeting) await this.tell(meeting);
    } catch (e) {
      this.log.warn(`meeting_live ${meetingId}: ${String(e)}`);
    }
  }

  /** A family invited once the meeting had started; before that, the staff's arrival tells it. */
  async invited(ref: InvitationRef, now = new Date()): Promise<void> {
    const read = await this.repo.meeting(ref.meetingId, ref.inviteeId);
    const meeting = await this.joinable(read, now);
    if (meeting && started(meeting, now)) await this.tell(meeting);
  }

  private async joinable(meeting: LiveMeeting | null, now: Date): Promise<LiveMeeting | null> {
    const open = meeting && canJoinMeeting(meeting, now, await this.repo.joinWindow());
    return open ? meeting : null;
  }

  private async tell(meeting: LiveMeeting): Promise<void> {
    await Promise.all(meetingLivePushes(meeting).map((t) => this.push.notifyProfiles(t)));
  }
}
