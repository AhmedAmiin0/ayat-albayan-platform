import { meMarketingRoutes as routes, type MarketingState } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { MeMarketingService } from './me-marketing.service';

/**
 * The signed-in guardian's own marketing stop. Not behind a CRM switch: the stop list applies to
 * every marketing send, switches on or off.
 */
@ApiBearerAuth()
@Controller()
export class MeMarketingController {
  constructor(private readonly marketing: MeMarketingService) {}

  @Route(routes.read)
  read(@CurrentUser() user: AuthUser): Promise<MarketingState> {
    return this.marketing.read(user);
  }

  @Route(routes.write)
  write(
    @RouteInput() { body }: RouteInputOf<typeof routes.write>,
    @CurrentUser() user: AuthUser,
  ): Promise<MarketingState> {
    return this.marketing.write(user, body);
  }
}
