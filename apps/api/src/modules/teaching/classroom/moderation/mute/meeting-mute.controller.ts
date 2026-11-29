import { participantIdentitySchema, roomModerationRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ZodParam } from '@/common/http/zod-inputs';
import { MuteLimit } from '@/modules/teaching/classroom/moderation/mute-limit';
import { MeetingMuteService } from './meeting-mute.service';
import { participantNotFound } from '@/modules/teaching/classroom/moderation/participant-param';

/** The same for internal meetings; the service then applies canMute. */
@ApiBearerAuth()
@Controller()
export class MeetingMuteController {
  constructor(
    private readonly mutes: MeetingMuteService,
    private readonly limit: MuteLimit,
  ) {}

  @Route(routes.muteInMeeting)
  @HttpCode(204)
  async mute(
    @ZodParam('identity', participantIdentitySchema, participantNotFound) identity: string,
    @RouteInput() { params, body }: RouteInputOf<typeof routes.muteInMeeting>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    this.limit.assert(user);
    await this.mutes.meeting({ user, id: params.id, identity, source: body.source });
  }
}
