import { portalJoinRoutes as routes, type PortalJoinTarget } from '@ab/shared';
import { Controller, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PortalJoinService } from './portal-join.service';

/** The family's join link (docs/71 Part 3): by lesson only, since the link names no student. */
@ApiBearerAuth()
@Controller()
export class PortalJoinController {
  constructor(@Inject(PortalJoinService) private readonly join: PortalJoinService) {}

  @Route(routes.target)
  target(
    @RouteInput() { params }: RouteInputOf<typeof routes.target>,
    @CurrentUser() user: AuthUser,
  ): Promise<PortalJoinTarget> {
    return this.join.target({ user, lessonId: params.lessonId });
  }
}
