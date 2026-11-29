import { canMute, meetingRoomName } from '@ab/schedule';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import {
  meetingRoleOf,
  roleOfIdentity,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import { assertConfigured } from '@/modules/teaching/classroom/moderation/moderation.livekit';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import type { MuteInput } from './mute.types';
import { applyMute, cannotMute } from './mute.apply';

/** The same in an internal meeting: the target's role is the one in its server-minted identity. */
@Injectable()
export class MeetingMuteService {
  constructor(
    private readonly meetings: InternalMeetingsRepo,
    private readonly livekit: LivekitApi,
  ) {}

  /** 204; 400, 404 meeting_not_found / participant_not_found, 403, 503, 502. */
  async meeting(input: MuteInput): Promise<void> {
    assertConfigured(this.livekit);
    const { source } = input;
    const meeting = await this.meetings.byId(input.id);
    if (!meeting) throw notFound('meeting_not_found');
    const role = meetingRoleOf(input.user, meeting);
    if (!role) throw new ForbiddenException();
    const target = roleOfIdentity(input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canMute(role, target)) throw cannotMute();
    await applyMute(this.livekit, {
      room: meetingRoomName(meeting.id),
      identity: input.identity,
      source,
    });
  }
}
