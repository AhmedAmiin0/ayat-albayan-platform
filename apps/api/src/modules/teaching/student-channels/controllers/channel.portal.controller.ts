import {
  channelPortalRoutes,
  type ChannelMessageView,
  type ChannelPage,
  type ChannelUnread,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { ChannelService } from '@/modules/teaching/student-channels/channel.service';

type Family<K extends keyof typeof channelPortalRoutes> = RouteInputOf<
  (typeof channelPortalRoutes)[K]
>;

/** The family portal chat (docs/31 §2): the guardian or the student, for their own student only. */
@ApiBearerAuth()
@Controller()
export class PortalChannelController {
  constructor(
    private readonly access: ChannelAccess,
    private readonly channels: ChannelService,
  ) {}

  @Route(channelPortalRoutes.page)
  async messages(
    @RouteInput() { params, query }: Family<'page'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelPage> {
    return this.channels.page(await this.access.family(user, params.id), query.before);
  }

  @Route(channelPortalRoutes.post)
  async post(
    @RouteInput() { params, body }: Family<'post'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelMessageView> {
    return this.channels.post(await this.access.family(user, params.id), body);
  }

  @Route(channelPortalRoutes.read)
  @HttpCode(204)
  async read(@RouteInput() { params, body }: Family<'read'>, @CurrentUser() user: AuthUser) {
    await this.channels.read(await this.access.family(user, params.id), body.at);
  }

  @Route(channelPortalRoutes.unread)
  async unread(
    @RouteInput() { params }: Family<'unread'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelUnread> {
    return this.channels.unread(await this.access.family(user, params.id));
  }
}
