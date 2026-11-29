import { webPushRoutes, type WebPushKey } from '@ab/shared';
import { Controller, HttpCode, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { loadEnv, webPushEnv } from '@/config/env/env';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { NotificationsRepo } from './notifications.repo';

type PushInput<K extends keyof typeof webPushRoutes> = RouteInputOf<(typeof webPushRoutes)[K]>;

/** Browser push registration (R-NOT-02): the caller's own browsers. */
@ApiBearerAuth()
@Controller()
export class WebPushController {
  constructor(private readonly queries: NotificationsRepo) {}

  /** The VAPID public key the browser subscribes with; null = browser push is off here. */
  @Route(webPushRoutes.key)
  key(): WebPushKey {
    return { publicKey: webPushEnv(loadEnv())?.publicKey ?? null };
  }

  /** Idempotent. 401 for a token without a session: never a row nobody's session owns. */
  @Route(webPushRoutes.subscribe)
  @HttpCode(204)
  async subscribe(
    @RouteInput() { body }: PushInput<'subscribe'>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    if (!user.sessionId) throw new UnauthorizedException('no_session');
    await this.queries.subscribe(user.id, body, user.sessionId);
  }

  @Route(webPushRoutes.unsubscribe)
  @HttpCode(204)
  unsubscribe(
    @RouteInput() { query }: PushInput<'unsubscribe'>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.queries.unsubscribe(user.id, query.endpoint);
  }
}
