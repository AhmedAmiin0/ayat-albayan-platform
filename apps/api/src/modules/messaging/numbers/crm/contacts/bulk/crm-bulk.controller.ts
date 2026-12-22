import { crmContactsBulkRoutes as routes, type CrmBulkResult } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmBulkAssignService } from './crm-bulk-assign.service';
import { CrmBulkListService } from './crm-bulk-list.service';
import { CrmBulkTagsService } from './crm-bulk-tags.service';

/** Bulk tag, untag, assign and «add to a chat list» (R-LEAD-02, R-MSG-04). */
@CrmContactsController()
export class CrmBulkController {
  constructor(
    private readonly tags: CrmBulkTagsService,
    private readonly assigns: CrmBulkAssignService,
    private readonly lists: CrmBulkListService,
  ) {}

  @Route(routes.tag)
  @HttpCode(200)
  tag(
    @RouteInput() { body }: RouteInputOf<typeof routes.tag>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmBulkResult> {
    return this.tags.tag({ body, user });
  }

  @Route(routes.untag)
  @HttpCode(200)
  untag(
    @RouteInput() { body }: RouteInputOf<typeof routes.untag>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmBulkResult> {
    return this.tags.untag({ body, user });
  }

  @Route(routes.assign)
  @HttpCode(200)
  assign(
    @RouteInput() { body }: RouteInputOf<typeof routes.assign>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmBulkResult> {
    return this.assigns.assign({ body, user });
  }

  @Route(routes.list)
  @HttpCode(200)
  list(
    @RouteInput() { body }: RouteInputOf<typeof routes.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmBulkResult> {
    return this.lists.list({ body, user });
  }
}
