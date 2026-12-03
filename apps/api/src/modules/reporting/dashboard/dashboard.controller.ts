import {
  dashboardRoutes as routes,
  type DashboardResponse,
  type DashboardWork,
  type DateRangeQuery,
} from '@ab/money';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route } from '@/common/http/route';
import { ZodQuery } from '@/common/http/zod-inputs';
import { DashboardService } from './dashboard.service';
import { parseRange } from './range';

/** The /admin home (R-RPT-01, R-RPT-02). Admin only: it reads every teacher's and family's data. */
@ApiBearerAuth()
@Controller()
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  // parseRange keeps the range's own 400 codes (invalid_range, range_too_large), which
  // @RouteInput() would answer as validation_failed.
  @Route(routes.summary)
  summary(
    @ZodQuery(routes.summary.query, parseRange) range: DateRangeQuery,
  ): Promise<DashboardResponse> {
    return this.dashboard.summary(range);
  }

  /** The admin's queue behind the KPI strip: pending reports, unpaid packages, open tasks. */
  @Route(routes.work)
  work(): Promise<DashboardWork> {
    return this.dashboard.queue();
  }
}
