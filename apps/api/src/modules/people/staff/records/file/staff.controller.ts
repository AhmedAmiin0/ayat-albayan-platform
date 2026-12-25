import { staffRoutes, type StaffFile } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser, SignedIn } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffFileController } from '@/modules/people/staff/records/access';
import { StaffFileService } from './staff-file.service';

/** One staff file: read by a right or by the leader (StaffAccess), written with staff.write. */
@StaffFileController()
export class StaffController {
  constructor(private readonly files: StaffFileService) {}

  @Route(staffRoutes.one)
  @SignedIn()
  one(
    @RouteInput() { params }: RouteInputOf<typeof staffRoutes.one>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffFile> {
    return this.files.one(params.id, user);
  }

  @Route(staffRoutes.create)
  create(
    @RouteInput() { body }: RouteInputOf<typeof staffRoutes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffFile> {
    return this.files.create(body, user);
  }

  @Route(staffRoutes.patch)
  update(
    @RouteInput() { params, body }: RouteInputOf<typeof staffRoutes.patch>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffFile> {
    return this.files.patch(params.id, body, user);
  }

  @Route(staffRoutes.remove)
  @HttpCode(204)
  remove(
    @RouteInput() { params }: RouteInputOf<typeof staffRoutes.remove>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.files.remove(params.id, user);
  }
}
