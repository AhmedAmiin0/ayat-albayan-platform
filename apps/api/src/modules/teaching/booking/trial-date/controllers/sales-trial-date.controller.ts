import { salesTrialDateRoutes } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { SalesTrialDates } from '@/modules/teaching/booking/trial-date/sales-trial-date.service';

type SalesInput<K extends keyof typeof salesTrialDateRoutes> = RouteInputOf<
  (typeof salesTrialDateRoutes)[K]
>;

/** The same for an assistant from the family's chat, scoped like her trial booking. */
@ApiBearerAuth()
@Controller()
export class SalesTrialDateController {
  constructor(private readonly dates: SalesTrialDates) {}

  @Route(salesTrialDateRoutes.history)
  history(@RouteInput() { query }: SalesInput<'history'>, @CurrentUser() user: AuthUser) {
    return this.dates.history(query.studentId, user);
  }

  @Route(salesTrialDateRoutes.check)
  @HttpCode(200)
  async check(@RouteInput() { body }: SalesInput<'check'>, @CurrentUser() user: AuthUser) {
    return { conflicts: await this.dates.check(body, user) };
  }

  @Route(salesTrialDateRoutes.pick)
  pick(@RouteInput() { body }: SalesInput<'pick'>, @CurrentUser() user: AuthUser) {
    return this.dates.pick(body, user);
  }
}
