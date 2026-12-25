import { crmBroadcastRoutes as routes } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BroadcastsController } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastRunService } from './broadcast-run.service';

/** Start, move and test a campaign; 404 while campaigns are off. */
@BroadcastsController()
export class BroadcastRunController {
  constructor(private readonly runs: BroadcastRunService) {}

  @Route(routes.start)
  @HttpCode(202)
  start(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.start>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.runs.start({ id: params.id, user }, body);
  }

  @Route(routes.move)
  move(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.move>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.runs.move({ id: params.id, user }, body);
  }

  @Route(routes.test)
  @HttpCode(202)
  test(@RouteInput() { params }: RouteInputOf<typeof routes.test>, @CurrentUser() user: AuthUser) {
    return this.runs.test({ id: params.id, user });
  }
}
