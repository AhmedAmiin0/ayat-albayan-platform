import { crmContactsBulkRoutes as routes, type CrmBulkResult } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmMergeService } from './crm-merge.service';

/** Merging two contacts into the one the user keeps (R-LEAD-01). */
@CrmContactsController()
export class CrmMergeController {
  constructor(private readonly merges: CrmMergeService) {}

  @Route(routes.merge)
  @HttpCode(200)
  merge(
    @RouteInput() { body }: RouteInputOf<typeof routes.merge>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmBulkResult> {
    return this.merges.merge(body, user);
  }
}
