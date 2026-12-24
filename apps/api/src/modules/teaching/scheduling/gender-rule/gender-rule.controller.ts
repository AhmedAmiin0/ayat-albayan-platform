import { genderRuleRoutes as routes, type GenderRuleView } from '@ab/settings';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { GenderRuleService } from './gender-rule.service';

@ApiBearerAuth()
@Controller()
export class GenderRuleController {
  constructor(private readonly rule: GenderRuleService) {}

  @Route(routes.view)
  view(@CurrentUser() user: AuthUser): Promise<GenderRuleView> {
    return this.rule.view(user.id);
  }

  @Route(routes.save)
  save(
    @RouteInput() { body }: RouteInputOf<typeof routes.save>,
    @CurrentUser() user: AuthUser,
  ): Promise<GenderRuleView> {
    return this.rule.save(body, user.id);
  }
}
