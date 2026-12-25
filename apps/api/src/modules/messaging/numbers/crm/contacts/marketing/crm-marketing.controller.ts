import { crmMarketingRoutes as routes, type MarketingState } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmMarketingService } from './crm-marketing.service';

/** A contact's marketing stop; 404 while contacts are off. */
@CrmContactsController()
export class CrmMarketingController {
  constructor(private readonly marketing: CrmMarketingService) {}

  @Route(routes.read)
  read(
    @RouteInput() { params }: RouteInputOf<typeof routes.read>,
    @CurrentUser() user: AuthUser,
  ): Promise<MarketingState> {
    return this.marketing.read(user, params.id);
  }

  @Route(routes.write)
  write(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.write>,
    @CurrentUser() user: AuthUser,
  ): Promise<MarketingState> {
    return this.marketing.write({ user, id: params.id, body });
  }
}
