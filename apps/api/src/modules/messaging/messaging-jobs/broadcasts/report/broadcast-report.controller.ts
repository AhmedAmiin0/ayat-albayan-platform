import { crmBroadcastRoutes as routes, type BroadcastPeoplePage } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BroadcastsController } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastReportService } from './broadcast-report.service';

/** A campaign's people and tagging them; 404 while campaigns are off. */
@BroadcastsController()
export class BroadcastReportController {
  constructor(private readonly report: BroadcastReportService) {}

  @Route(routes.people)
  people(
    @RouteInput() { params, query }: RouteInputOf<typeof routes.people>,
    @CurrentUser() user: AuthUser,
  ): Promise<BroadcastPeoplePage> {
    return this.report.people({ id: params.id, user }, query);
  }

  @Route(routes.tag)
  tag(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.tag>,
    @CurrentUser() user: AuthUser,
  ): Promise<{ added: number; skipped: number }> {
    return this.report.tag({ id: params.id, user }, body);
  }
}
