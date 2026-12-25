import { staffRoutes, type StaffPage } from '@ab/shared';
import { CurrentUser, SignedIn } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffFileController } from '@/modules/people/staff/records/access';
import { StaffListService } from './staff-list.service';

/** The list of staff: signed in only, because StaffAccess also answers a leader without a key. */
@StaffFileController()
export class StaffListController {
  constructor(private readonly lists: StaffListService) {}

  @Route(staffRoutes.list)
  @SignedIn()
  list(
    @RouteInput() { query }: RouteInputOf<typeof staffRoutes.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffPage> {
    return this.lists.list(query, user);
  }
}
