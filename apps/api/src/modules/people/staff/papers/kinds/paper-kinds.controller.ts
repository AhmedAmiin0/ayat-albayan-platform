import { staffPaperKindRoutes, type StaffPaperKind, type StaffPaperKinds } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffFileController } from '@/modules/people/staff/records';
import { PaperKindsService } from './paper-kinds.service';

@StaffFileController()
export class PaperKindsController {
  constructor(private readonly kinds: PaperKindsService) {}

  @Route(staffPaperKindRoutes.list)
  async list(): Promise<StaffPaperKinds> {
    return this.kinds.list();
  }

  @Route(staffPaperKindRoutes.create)
  async create(
    @RouteInput() { body }: RouteInputOf<typeof staffPaperKindRoutes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaperKind> {
    return this.kinds.create(body, user.id);
  }

  @Route(staffPaperKindRoutes.patch)
  async update(
    @RouteInput() { params, body }: RouteInputOf<typeof staffPaperKindRoutes.patch>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPaperKind> {
    return this.kinds.patch(params.id, body, user.id);
  }
}
