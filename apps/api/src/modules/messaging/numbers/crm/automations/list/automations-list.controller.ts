import {
  crmAutomationRoutes as routes,
  type AutomationDetail,
  type AutomationList,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AutomationsController } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationsListService } from './automations-list.service';

@AutomationsController()
export class AutomationsListController {
  constructor(private readonly service: AutomationsListService) {}

  @Route(routes.list)
  list(@CurrentUser() user: AuthUser): Promise<AutomationList> {
    return this.service.list(user);
  }

  @Route(routes.create)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<AutomationDetail> {
    return this.service.create(user, body);
  }
}
