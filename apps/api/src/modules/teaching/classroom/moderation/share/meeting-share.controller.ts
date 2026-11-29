import { participantIdentitySchema, roomModerationRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ZodParam } from '@/common/http/zod-inputs';
import { MeetingShareGrantService } from './meeting-share-grant.service';
import { participantNotFound } from '@/modules/teaching/classroom/moderation/participant-param';

/** The same for internal meetings; the service requires teacher, admin or assistant. */
@ApiBearerAuth()
@Controller()
export class MeetingShareController {
  constructor(private readonly shares: MeetingShareGrantService) {}

  @Route(routes.shareInMeeting)
  @HttpCode(204)
  async share(
    @ZodParam('identity', participantIdentitySchema, participantNotFound) identity: string,
    @RouteInput() { params, body }: RouteInputOf<typeof routes.shareInMeeting>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.shares.meeting({ user, id: params.id, identity, allow: body.allow });
  }
}
