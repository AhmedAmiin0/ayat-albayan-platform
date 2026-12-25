import { canRemove, meetingRoomName } from '@ab/schedule';
import { ForbiddenException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { InternalMeetingsRepo } from './internal-meetings.repo';
import { meetingRoleOf, roleOfIdentity } from './internal-meetings.token';
import { RoomControlRegistry } from '@/modules/teaching/classroom/engines';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';

/** Removal has no persistent block: the guest link is shared, so a removed guest may return. */
@Injectable()
export class InternalMeetingKickService {
  constructor(
    private readonly queries: InternalMeetingsRepo,
    private readonly rooms: RoomControlRegistry,
  ) {}

  /** 503, 404 meeting_not_found / participant_not_found, 403 cannot_remove, 502 refused. */
  async remove(input: { user: AuthUser; id: string; identity: string }): Promise<void> {
    if (!this.rooms.configured) throw notConfigured();
    const meeting = await this.queries.byId(input.id);
    if (!meeting) throw notFound('meeting_not_found');
    const role = meetingRoleOf(input.user, meeting);
    if (!role) throw new ForbiddenException();
    const target = roleOfIdentity(input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canRemove(role, target)) throw new HttpException({ code: 'cannot_remove', message: 'cannot_remove' }, HttpStatus.FORBIDDEN);
    const room = meetingRoomName(meeting.id);
    await (await this.rooms.of(room)).remove({ room, identity: input.identity });
  }
}
