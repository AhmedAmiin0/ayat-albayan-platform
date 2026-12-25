import {
  crmBroadcastRoutes as routes,
  type BroadcastList,
  type BroadcastTemplate,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BroadcastsController } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastTemplatesService } from './broadcast-templates.service';
import { BroadcastsListService } from './broadcasts-list.service';

/** The campaigns list, a new draft and the usable templates; 404 while campaigns are off. */
@BroadcastsController()
export class BroadcastsListController {
  constructor(
    private readonly list: BroadcastsListService,
    private readonly templates: BroadcastTemplatesService,
  ) {}

  @Route(routes.list)
  page(
    @RouteInput() { query }: RouteInputOf<typeof routes.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<BroadcastList> {
    return this.list.list(user, query);
  }

  @Route(routes.create)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<{ id: string }> {
    return this.list.create(user, body);
  }

  @Route(routes.templates)
  usable(@CurrentUser() user: AuthUser): Promise<{ items: BroadcastTemplate[] }> {
    return this.templates.usable(user);
  }
}
