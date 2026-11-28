import { activityRoutes as routes, activitySessionRoutes, type ActivityPage } from '@ab/shared';
import { Controller, HttpCode, HttpException, HttpStatus, Ip } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { asResponse } from '@/common/http/returns';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { WindowCounter } from '@/modules/teaching/feedback/public/feedback.window-counter';
import { CurrentUser, Public, SignedIn } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { ActivityRepo } from './activity.repo';

/** Admin only, paged, filtered and sorted (R-NFR-08). */
@ApiBearerAuth()
@Controller()
export class ActivityController {
  constructor(private readonly activity: ActivityRepo) {}

  @Route(routes.list)
  async list(@RouteInput() { query }: RouteInputOf<typeof routes.list>): Promise<ActivityPage> {
    return asResponse(routes.list.response, await this.activity.list(query));
  }
}

function tooMany(): HttpException {
  return new HttpException({ code: 'too_many_requests', message: 'too_many_requests' }, HttpStatus.TOO_MANY_REQUESTS);
}

/**
 * Sign-in happens against Supabase Auth from the browser, so the web reports it here; the
 * ActivityInterceptor writes the row (authSession.login / .logout / .loginFailed). The handlers do
 * nothing else. No body is expected, and values are never stored: a failed sign-in keeps no email,
 * only IP and user agent (plus the names of any fields a client did send).
 * Rate-limited per user (30) and, for failures, per IP (20), each per 10 minutes.
 */
@SignedIn()
@Controller()
export class AuthSessionController {
  private readonly perUser = new WindowCounter(30);
  private readonly perIp = new WindowCounter(20);

  @ApiBearerAuth()
  @Route(activitySessionRoutes.login)
  @HttpCode(204)
  login(@CurrentUser() user: AuthUser): void {
    if (!this.perUser.allow(user.id, Date.now())) throw tooMany();
  }

  /** Called before supabase.auth.signOut(), while the token is still valid. */
  @ApiBearerAuth()
  @Route(activitySessionRoutes.logout)
  @HttpCode(204)
  logout(@CurrentUser() user: AuthUser): void {
    if (!this.perUser.allow(user.id, Date.now())) throw tooMany();
  }

  @Public()
  @Route(activitySessionRoutes.loginFailed)
  @HttpCode(204)
  loginFailed(@Ip() ip: string): void {
    if (!this.perIp.allow(ip, Date.now())) throw tooMany();
  }
}
