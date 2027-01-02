import { staffEndingRoutes, type StaffEnding, type StaffFile } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffAccess, StaffFileController } from '@/modules/people/staff/records/access';
import { StaffEndingService } from './staff-ending.service';
import { StaffOpenWork } from './staff-open-work';

@StaffFileController()
export class StaffEndingController {
  constructor(
    private readonly access: StaffAccess,
    private readonly work: StaffOpenWork,
    private readonly ending: StaffEndingService,
  ) {}

  @Route(staffEndingRoutes.open)
  async open(
    @RouteInput() { params }: RouteInputOf<typeof staffEndingRoutes.open>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffEnding> {
    return this.work.of(await this.access.toWrite(user, params.id), user);
  }

  @Route(staffEndingRoutes.end)
  endWork(
    @RouteInput() { params, body }: RouteInputOf<typeof staffEndingRoutes.end>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffFile> {
    return this.ending.end(params.id, body, user);
  }

  @Route(staffEndingRoutes.undo)
  undoEnd(
    @RouteInput() { params, query }: RouteInputOf<typeof staffEndingRoutes.undo>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffFile> {
    return this.ending.undo({ id: params.id, version: query.version }, user);
  }
}
