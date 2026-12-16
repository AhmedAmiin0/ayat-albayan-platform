import {
  priceListRoutes as routes,
  type PriceListVersion,
  type PriceListVersions,
  type StudentPricePlan,
} from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PricePlans } from './price-plans';
import { PriceTables } from './price-tables';

/** Admin price versions (docs/71 Part 4): list, publish the next one, a student's plan. */
@ApiBearerAuth()
@Controller()
export class PriceListsController {
  constructor(
    private readonly tables: PriceTables,
    private readonly plans: PricePlans,
  ) {}

  @Route(routes.versions)
  async versions(): Promise<PriceListVersions> {
    return { versions: await this.tables.versions() };
  }

  /** 201 with the new version; a retry of the same clientRequestId answers the one it made. */
  @Route(routes.publish)
  publish(
    @RouteInput() { body }: RouteInputOf<typeof routes.publish>,
    @CurrentUser() user: AuthUser,
  ): Promise<PriceListVersion> {
    const { data, note, clientRequestId } = body;
    return this.tables.publish({ data, note, actorId: user.id, requestId: clientRequestId });
  }

  @Route(routes.studentPlan)
  studentPlan(
    @RouteInput() { params }: RouteInputOf<typeof routes.studentPlan>,
    @CurrentUser() user: AuthUser,
  ): Promise<StudentPricePlan> {
    return this.plans.planFor(user, params.studentId);
  }

  @Route(routes.changePlan)
  changePlan(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.changePlan>,
    @CurrentUser() user: AuthUser,
  ): Promise<StudentPricePlan> {
    const { studentId } = params;
    return this.plans.change({ studentId, priceListId: body.priceListId, actorId: user.id });
  }
}
