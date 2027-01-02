import { staffRoutes, type StaffMe } from '@ab/shared';
import { CurrentUser, SignedIn } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route } from '@/common/http/route';
import { StaffAccess, StaffFileController } from '@/modules/people/staff/records/access';
import { StaffMeService } from './staff-me.service';

@StaffFileController()
export class StaffMeController {
  constructor(
    private readonly access: StaffAccess,
    private readonly me: StaffMeService,
  ) {}

  @Route(staffRoutes.me)
  @SignedIn()
  async mine(@CurrentUser() user: AuthUser): Promise<StaffMe> {
    return this.me.of(await this.access.own(user));
  }
}
