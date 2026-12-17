import { metaAppsRoutes as routes, type MetaAppCheck, type MetaAppView } from '@ab/shared';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { MetaAppsCheck } from '@/modules/messaging/numbers/meta-apps/check';
import { MetaAppsService } from './meta-apps.service';

/** docs/71 part 1: secrets are write-only; the check decides «now» on the server. */
@ApiBearerAuth()
@Controller()
export class MetaAppsController {
  constructor(
    @Inject(MetaAppsService) private readonly apps: MetaAppsService,
    @Inject(MetaAppsCheck) private readonly checker: MetaAppsCheck,
  ) {}

  @Route(routes.list)
  list(): Promise<MetaAppView[]> {
    return this.apps.list();
  }

  @Route(routes.create)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<MetaAppView> {
    return this.apps.create(body, user.id);
  }

  @Route(routes.update)
  update(
    @RouteInput() input: RouteInputOf<typeof routes.update>,
    @CurrentUser() user: AuthUser,
  ): Promise<MetaAppView> {
    return this.apps.update(input.params.id, input.body, user.id);
  }

  @Route(routes.remove)
  @HttpCode(204)
  remove(
    @RouteInput() input: RouteInputOf<typeof routes.remove>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.apps.remove(input.params.id, user.id);
  }

  @Route(routes.setSecret)
  setSecret(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.setSecret>,
    @CurrentUser() user: AuthUser,
  ): Promise<MetaAppView> {
    return this.apps.setSecret({ ...params, value: body.value }, user.id);
  }

  @Route(routes.clearSecret)
  clearSecret(
    @RouteInput() { params }: RouteInputOf<typeof routes.clearSecret>,
    @CurrentUser() user: AuthUser,
  ): Promise<MetaAppView> {
    return this.apps.clearSecret(params, user.id);
  }

  @Route(routes.check)
  @HttpCode(200)
  check(@RouteInput() { params }: RouteInputOf<typeof routes.check>): Promise<MetaAppCheck> {
    return this.checker.check(params.id, new Date());
  }
}
