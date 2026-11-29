import { participantIdentitySchema, roomModerationRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ZodParam } from '@/common/http/zod-inputs';
import { MuteLimit } from '@/modules/teaching/classroom/moderation/mute-limit';
import { MuteService } from './mute.service';
import { participantNotFound } from '@/modules/teaching/classroom/moderation/participant-param';

// The identity keeps its own 404 on ZodParam; it comes before @RouteInput because Nest runs the
// later param's pipe first, so a bad body or id still answers 400 first.

/** 204; 400, 403 cannot_mute, 404 participant_not_found, 429, 503, 502. */
@ApiBearerAuth()
@Controller()
export class LessonMuteController {
  constructor(
    private readonly mutes: MuteService,
    private readonly limit: MuteLimit,
  ) {}

  @Route(routes.muteInLesson)
  @HttpCode(204)
  async mute(
    @ZodParam('identity', participantIdentitySchema, participantNotFound) identity: string,
    @RouteInput() { params, body }: RouteInputOf<typeof routes.muteInLesson>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    this.limit.assert(user);
    await this.mutes.lesson({ user, id: params.id, identity, source: body.source });
  }
}
