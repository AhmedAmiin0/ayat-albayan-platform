import { authMeRoutes, authMeSchema, type AuthMe } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route } from '@/common/http/route';
import { asResponse } from '@/common/http/returns';
import { CurrentUser, SignedIn } from './decorators';
import { MeZoneRepo } from './me-zone.repo';
import type { AuthUser } from './verify-token';

@ApiBearerAuth()
@Controller()
export class AuthController {
  constructor(private readonly zones: MeZoneRepo) {}

  /** tz null means the device's zone, locale null keeps the app's language (docs/34 §2). */
  @Route(authMeRoutes.me)
  @SignedIn()
  async me(@CurrentUser() user: AuthUser): Promise<AuthMe> {
    const { isTest = false, ...me } = user;
    const reads = [this.zones.zoneOf(user.id), this.zones.localeOf(user.id)] as const;
    const [tz, locale] = await Promise.all(reads);
    const permissions = [...(user.permissions ?? [])];
    return asResponse(authMeSchema, { ...me, permissions, tz, locale, is_test: isTest });
  }
}
