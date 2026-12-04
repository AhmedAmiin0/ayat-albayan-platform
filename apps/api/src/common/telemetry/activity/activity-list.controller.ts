import { activityRoutes as routes, type ActivityPage } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { asResponse } from '@/common/http/returns';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ActivityRepo } from './activity.repo';

/** Admin only, paged, filtered and sorted (R-NFR-08). */
@ApiBearerAuth()
@Controller()
export class ActivityController {
  constructor(private readonly activity: ActivityRepo) {}

  @Route(routes.list)
  async list(@RouteInput() { query }: RouteInputOf<typeof routes.list>): Promise<ActivityPage> {
    return asResponse(routes.list.response, await this.activity.list(query));
  }
}
