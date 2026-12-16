import { channelMediaRoutes, type ChannelMediaPage } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { ChannelMediaTabs } from './media-tabs.service';

type Input<K extends keyof typeof channelMediaRoutes> = RouteInputOf<
  (typeof channelMediaRoutes)[K]
>;

/** A chat's saved media, on the thread's own access rules (404 for another's student). */
@ApiBearerAuth()
@Controller()
export class ChannelMediaTabsController {
  constructor(
    private readonly access: ChannelAccess,
    private readonly tabs: ChannelMediaTabs,
  ) {}

  @Route(channelMediaRoutes.teacher)
  async teacher(
    @RouteInput() { params, query }: Input<'teacher'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelMediaPage> {
    return this.tabs.page(await this.access.teacher(user, params.studentId), query);
  }

  @Route(channelMediaRoutes.portal)
  async portal(
    @RouteInput() { params, query }: Input<'portal'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelMediaPage> {
    return this.tabs.page(await this.access.family(user, params.id), query);
  }
}
