import {
  canMute,
  JOIN_ROLES,
  lessonRoomName,
  meetingRoomName,
  type JoinRole,
  type MuteSource,
} from '@ab/schedule';
import { ForbiddenException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { RoomControlRegistry } from '@/modules/teaching/classroom/engines';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { meetingRoleOf, roleOfIdentity } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { ModerationRepo } from './moderation.repo';

interface MuteInput {
  user: AuthUser;
  /** The lesson id, or the internal meeting id. */
  id: string;
  identity: string;
  source: MuteSource;
}

const cannotMute = (): HttpException => new HttpException({ code: 'cannot_mute', message: 'cannot_mute' }, HttpStatus.FORBIDDEN);
const asJoinRole = (role: string): JoinRole | null => JOIN_ROLES.find((r) => r === role) ?? null;

function assertConfigured(rooms: RoomControlRegistry): void {
  if (!rooms.configured) throw notConfigured();
}

/** Only someone below the muter (canMute); the participant may turn it back on; nothing stored. */
@Injectable()
export class MuteService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly moderation: ModerationRepo,
    private readonly rooms: RoomControlRegistry,
  ) {}

  /** 204; 400 body, 404 participant_not_found, 403 cannot_mute, 503, 502. */
  async lesson(input: MuteInput): Promise<void> {
    assertConfigured(this.rooms);
    const { source } = input;
    const { lesson, role } = await this.roles.resolve(input.user, input.id);
    const target = await this.moderation.participant(lesson.id, input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canMute(role, asJoinRole(target.role))) throw cannotMute();
    const room = lessonRoomName(lesson.id);
    await (await this.rooms.of(room)).mute({ room, identity: target.identity, source });
  }
}

/** The same in an internal meeting: the target's role is the one in its server-minted identity. */
@Injectable()
export class MeetingMuteService {
  constructor(
    private readonly meetings: InternalMeetingsRepo,
    private readonly rooms: RoomControlRegistry,
  ) {}

  /** 204; 400, 404 meeting_not_found / participant_not_found, 403, 503, 502. */
  async meeting(input: MuteInput): Promise<void> {
    assertConfigured(this.rooms);
    const { source } = input;
    const meeting = await this.meetings.byId(input.id);
    if (!meeting) throw notFound('meeting_not_found');
    const role = meetingRoleOf(input.user, meeting);
    if (!role) throw new ForbiddenException();
    const target = roleOfIdentity(input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canMute(role, target)) throw cannotMute();
    const room = meetingRoomName(meeting.id);
    await (await this.rooms.of(room)).mute({ room, identity: input.identity, source });
  }
}
