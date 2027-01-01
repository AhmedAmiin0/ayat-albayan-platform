import { portalMeetingRoutes as routes, type PortalRunningMeeting } from '@ab/shared';
import type { RoomJoinResult } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PortalMeetingsService } from './portal-meetings.service';

/** The meetings the family's student was invited to: the running one, and its join. */
@ApiBearerAuth()
@Controller()
export class PortalMeetingsController {
  constructor(@Inject(PortalMeetingsService) private readonly meetings: PortalMeetingsService) {}

  /** The invited meeting open now, or the next to open today; 404 student_not_found. */
  @Route(routes.running)
  running(
    @RouteInput() { params }: RouteInputOf<typeof routes.running>,
    @CurrentUser() user: AuthUser,
  ): Promise<PortalRunningMeeting> {
    return this.meetings.running({ user, studentId: params.id });
  }

  /** 404 student_not_found | meeting_not_found, 410 meeting_ended | join_closed, 403, 429, 503. */
  @Route(routes.join)
  @HttpCode(200)
  join(
    @RouteInput() { params }: RouteInputOf<typeof routes.join>,
    @CurrentUser() user: AuthUser,
  ): Promise<RoomJoinResult> {
    return this.meetings.join({ user, studentId: params.id, meetingId: params.meetingId });
  }
}
