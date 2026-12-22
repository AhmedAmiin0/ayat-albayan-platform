import {
  crmContactsCatalogRoutes as routes,
  type CrmSavedView,
  type CrmSavedViews,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmViewsService } from './crm-views.service';

/** The caller's own saved views of the contacts list; 404 while contacts are off. */
@CrmContactsController()
export class CrmViewsController {
  constructor(private readonly views: CrmViewsService) {}

  @Route(routes.views)
  list(@CurrentUser() user: AuthUser): Promise<CrmSavedViews> {
    return this.views.list(user);
  }

  @Route(routes.addView)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.addView>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmSavedView> {
    return this.views.create(body, user);
  }

  @Route(routes.renameView)
  rename(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.renameView>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmSavedView> {
    return this.views.rename({ id: params.id, user }, body.name);
  }

  @Route(routes.removeView)
  @HttpCode(204)
  remove(
    @RouteInput() { params }: RouteInputOf<typeof routes.removeView>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.views.remove({ id: params.id, user });
  }
}
