import { hrConfigRoutes as routes, type HrSettingsView } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { HrConfigService } from './hr-config.service';

/** The HR settings page: the module, its parts and the single values. */
@ApiBearerAuth()
@Controller()
export class HrConfigController {
  constructor(private readonly config: HrConfigService) {}

  @Route(routes.view)
  view(): Promise<HrSettingsView> {
    return this.config.view();
  }

  @Route(routes.setPart)
  setPart(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.setPart>,
    @CurrentUser() user: AuthUser,
  ): Promise<HrSettingsView> {
    return this.config.setPart({ part: params.part, on: body.on }, user.id);
  }

  @Route(routes.saveValues)
  saveValues(
    @RouteInput() { body }: RouteInputOf<typeof routes.saveValues>,
    @CurrentUser() user: AuthUser,
  ): Promise<HrSettingsView> {
    return this.config.saveValues(body, user.id);
  }
}
