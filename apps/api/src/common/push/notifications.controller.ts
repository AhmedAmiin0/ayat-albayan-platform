import { meNotificationRoutes, type NotificationsPage } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { NotificationsRepo } from './notifications.repo';

type BellInput<K extends keyof typeof meNotificationRoutes> = RouteInputOf<
  (typeof meNotificationRoutes)[K]
>;

/** The bell (R-NOT-01): the caller's own notifications only, never an id from the request. */
@ApiBearerAuth()
@Controller()
export class NotificationsController {
  constructor(private readonly queries: NotificationsRepo) {}

  /** Newest first; `unread` is the badge. Superseded rows (a retimed lesson) are hidden. */
  @Route(meNotificationRoutes.list)
  list(
    @RouteInput() { query }: BellInput<'list'>,
    @CurrentUser() user: AuthUser,
  ): Promise<NotificationsPage> {
    return this.queries.list(user.id, query);
  }

  /** `{ ids }` marks those; no body / `{}` marks every unread row. Others' ids change nothing. */
  @Route(meNotificationRoutes.read)
  @HttpCode(204)
  read(@RouteInput() { body }: BellInput<'read'>, @CurrentUser() user: AuthUser): Promise<void> {
    return this.queries.readMine(user.id, body?.ids);
  }
}
