import { canGrantShare, lessonRoomName, meetingRoomName } from '@ab/schedule';
import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import { RoomControlRegistry } from '@/modules/teaching/classroom/engines';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { meetingRoleOf, roleOfIdentity } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { joinRoleOf, ModerationRepo } from './moderation.repo';

interface ShareGrantInput {
  user: AuthUser;
  /** The lesson id, or the internal meeting id. */
  id: string;
  identity: string;
  allow: boolean;
}

/** The right lives on the LiveKit participant, or on the seat on Agora, and ends with it. */
@Injectable()
export class ShareGrantService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly moderation: ModerationRepo,
    private readonly rooms: RoomControlRegistry,
  ) {}

  /** 204; 400 body, 404 participant_not_found, 403 cannot_grant_share, 503, 502. */
  async lesson(input: ShareGrantInput): Promise<void> {
    this.rooms.assertConfigured();
    const { allow } = input;
    const { lesson, role } = await this.roles.resolve(input.user, input.id);
    const target = await this.moderation.participant(lesson.id, input.identity);
    if (!target) throw notFound('participant_not_found');
    const its = joinRoleOf(target);
    if (!its || !canGrantShare(role, its)) throw forbidden('cannot_grant_share');
    const room = lessonRoomName(lesson.id);
    const { identity } = target;
    await (await this.rooms.of(room)).setScreenShare({ room, identity, role: its, allow });
  }
}

/** The same in an internal meeting: the target's role is the one in its server-minted identity. */
@Injectable()
export class MeetingShareGrantService {
  constructor(
    private readonly meetings: InternalMeetingsRepo,
    private readonly rooms: RoomControlRegistry,
  ) {}

  /** 204; 400, 404 meeting_not_found / participant_not_found, 403, 503, 502. */
  async meeting(input: ShareGrantInput): Promise<void> {
    this.rooms.assertConfigured();
    const { allow } = input;
    const meeting = await this.meetings.byId(input.id);
    if (!meeting) throw notFound('meeting_not_found');
    const role = meetingRoleOf(input.user, meeting);
    if (!role) throw new ForbiddenException();
    const target = roleOfIdentity(input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canGrantShare(role, target)) throw forbidden('cannot_grant_share');
    const room = meetingRoomName(meeting.id);
    const { identity } = input;
    await (await this.rooms.of(room)).setScreenShare({ room, identity, role: target, allow });
  }
}
