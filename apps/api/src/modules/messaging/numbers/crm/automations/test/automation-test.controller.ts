import { crmAutomationRoutes as routes } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AutomationsController } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationTestService } from './automation-test.service';

@AutomationsController()
export class AutomationTestController {
  constructor(private readonly tests: AutomationTestService) {}

  @Route(routes.test)
  @HttpCode(202)
  test(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.test>,
    @CurrentUser() user: AuthUser,
  ): Promise<{ run_id: string }> {
    return this.tests.test(user, params.id, body);
  }
}
