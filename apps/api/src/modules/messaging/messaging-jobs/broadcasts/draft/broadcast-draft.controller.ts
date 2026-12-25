import {
  crmBroadcastRoutes as routes,
  type BroadcastDetail,
  type BroadcastPreview,
} from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BroadcastsController } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastDraftService } from './broadcast-draft.service';

/** One campaign: its detail, its draft edits and its review; 404 while campaigns are off. */
@BroadcastsController()
export class BroadcastDraftController {
  constructor(private readonly drafts: BroadcastDraftService) {}

  @Route(routes.read)
  read(
    @RouteInput() { params }: RouteInputOf<typeof routes.read>,
    @CurrentUser() user: AuthUser,
  ): Promise<BroadcastDetail> {
    return this.drafts.read({ id: params.id, user });
  }

  @Route(routes.patch)
  patch(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.patch>,
    @CurrentUser() user: AuthUser,
  ): Promise<BroadcastDetail> {
    return this.drafts.patch({ id: params.id, user }, body);
  }

  @Route(routes.preview)
  preview(
    @RouteInput() { params }: RouteInputOf<typeof routes.preview>,
    @CurrentUser() user: AuthUser,
  ): Promise<BroadcastPreview> {
    return this.drafts.preview({ id: params.id, user });
  }
}
