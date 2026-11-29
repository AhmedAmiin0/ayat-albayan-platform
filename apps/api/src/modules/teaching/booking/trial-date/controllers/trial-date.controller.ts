import { trialDateRoutes } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { clientRequest } from '@/modules/teaching/booking/core/booking.payload';
import { TrialDates } from '@/modules/teaching/booking/trial-date/trial-date.service';

type AdminInput<K extends keyof typeof trialDateRoutes> = RouteInputOf<(typeof trialDateRoutes)[K]>;

/** Admin only; an upcoming trial moves (kept as rescheduled), else a new trial is booked. */
@ApiBearerAuth()
@Controller()
export class TrialDateController {
  constructor(private readonly dates: TrialDates) {}

  @Route(trialDateRoutes.history)
  history(@RouteInput() { query }: AdminInput<'history'>) {
    return this.dates.history(query.studentId);
  }

  @Route(trialDateRoutes.check)
  @HttpCode(200)
  async check(@RouteInput() { body }: AdminInput<'check'>) {
    return { conflicts: await this.dates.check(await this.dates.target(body)) };
  }

  @Route(trialDateRoutes.pick)
  async pick(@RouteInput() { body }: AdminInput<'pick'>, @CurrentUser() user: AuthUser) {
    const req = clientRequest(body, user.role);
    return (
      (await this.dates.replay(req, user.id)) ??
      this.dates.pick(await this.dates.target(req), user.id)
    );
  }
}
