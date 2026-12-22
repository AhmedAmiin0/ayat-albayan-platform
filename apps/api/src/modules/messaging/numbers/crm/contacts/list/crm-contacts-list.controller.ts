import {
  crmContactsReadRoutes as reads,
  type CrmContactCounts,
  type CrmContactPage,
  type CrmContactPeople,
} from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactsListService } from './crm-contacts-list.service';

/** The contacts list, its view counts and the people to own one (R-LEAD-01); 404 while off. */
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

  @Route(reads.people)
  people(@CurrentUser() user: AuthUser): Promise<CrmContactPeople> {
    return this.lists.people(user);
  }
}
