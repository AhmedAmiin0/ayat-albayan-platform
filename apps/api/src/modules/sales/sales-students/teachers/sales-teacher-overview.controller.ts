import { salesTeacherOverviewRoutes as routes } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { asResponse } from '@/common/http/returns';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { SalesTeacherOverviewService } from './sales-teacher-overview.service';

/** docs/16 row 36b: weekly slots in Riyadh and the last 30 days; never money or a link. */
@ApiBearerAuth()
@Controller()
export class SalesTeacherOverviewController {
  constructor(private readonly service: SalesTeacherOverviewService) {}

  /** 404 teacher_not_found for an unknown id. */
  @Route(routes.overview)
  async overview(@RouteInput() { params }: RouteInputOf<typeof routes.overview>) {
    return asResponse(routes.overview.response, await this.service.overview(params.id));
  }
}
