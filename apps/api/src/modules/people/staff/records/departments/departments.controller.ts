import { staffDepartmentRoutes, type StaffDepartment, type StaffDepartments } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffFileController } from '@/modules/people/staff/records/access';
import { StaffDepartmentsService } from './staff-departments.service';

@StaffFileController()
export class DepartmentsController {
  constructor(private readonly departments: StaffDepartmentsService) {}

  @Route(staffDepartmentRoutes.list)
  list(): Promise<StaffDepartments> {
    return this.departments.list();
  }

  @Route(staffDepartmentRoutes.create)
  create(
    @RouteInput() { body }: RouteInputOf<typeof staffDepartmentRoutes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffDepartment> {
    return this.departments.create(body, user.id);
  }

  @Route(staffDepartmentRoutes.patch)
  update(
    @RouteInput() { params, body }: RouteInputOf<typeof staffDepartmentRoutes.patch>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffDepartment> {
    return this.departments.patch(params.id, body, user.id);
  }
}
