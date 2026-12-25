import { crmAutomationRoutes as routes, type AutomationRuns } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AutomationsController } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationRunsService } from './automation-runs.service';

@AutomationsController()
export class AutomationRunsController {
  constructor(private readonly runs: AutomationRunsService) {}

  @Route(routes.runs)
  page(
    @RouteInput() { params, query }: RouteInputOf<typeof routes.runs>,
    @CurrentUser() user: AuthUser,
  ): Promise<AutomationRuns> {
    return this.runs.page(user, params.id, query);
  }

  @Route(routes.contactOpen)
  open(
    @RouteInput() { params }: RouteInputOf<typeof routes.contactOpen>,
    @CurrentUser() user: AuthUser,
  ): Promise<{ open: boolean }> {
    return this.runs.open(user, params.contactId);
  }

  @Route(routes.contactStop)
  @HttpCode(200)
  stop(
    @RouteInput() { params }: RouteInputOf<typeof routes.contactStop>,
    @CurrentUser() user: AuthUser,
  ): Promise<{ ended: number }> {
    return this.runs.stop(user, params.contactId);
  }
}
