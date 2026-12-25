import { portalMeetingRoutes as routes } from '@ab/shared';
import type { ClientEngine, RoomJoinResult } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ClientEngines } from '@/modules/teaching/classroom';
import { PortalMeetingsService } from './portal-meetings.service';

/** A meeting the family's student was invited to, opened from its chat card. */
@ApiBearerAuth()
@Controller()
export class PortalMeetingsController {
  constructor(@Inject(PortalMeetingsService) private readonly meetings: PortalMeetingsService) {}

  /** 404 student_not_found | meeting_not_found, 410 meeting_ended | join_closed, 403, 429, 503. */
  @Route(routes.join)
  @HttpCode(200)
  join(
    @RouteInput() { params }: RouteInputOf<typeof routes.join>,
    @CurrentUser() user: AuthUser,
    @ClientEngines() engines: ClientEngine[],
  ): Promise<RoomJoinResult> {
    const { id: studentId, meetingId } = params;
    return this.meetings.join({ user, studentId, meetingId, engines });
  }
}
