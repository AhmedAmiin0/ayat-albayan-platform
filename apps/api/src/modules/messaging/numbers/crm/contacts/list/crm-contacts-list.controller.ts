import {
  crmContactsReadRoutes as reads,
  type CrmContactCounts,
  type CrmContactPage,
} from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactsListService } from './crm-contacts-list.service';

/** The contacts list and its view counts (R-LEAD-01); 404 while contacts are off. */
@CrmContactsController()
export class CrmContactsListController {
  constructor(private readonly lists: CrmContactsListService) {}

  @Route(reads.list)
  list(
    @RouteInput() { query }: RouteInputOf<typeof reads.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmContactPage> {
    return this.lists.list(query, user);
  }

  @Route(reads.counts)
  counts(@CurrentUser() user: AuthUser): Promise<CrmContactCounts> {
    return this.lists.counts(user);
  }
}
